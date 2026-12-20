import { PRICING_CONFIG } from '../data/seed'
import type {
  BlendComposition,
  BottleSizeConfig,
  BottleSizeMl,
  ConcentrationCode,
  NoteLayer,
  PerfumeNote,
} from '../types'

export interface PyramidPercentages {
  top: number
  middle: number
  base: number
}

export interface LayerPriceBreakdown {
  noteId: string
  noteName: string
  pct: number
  ml: number
  pricePerMl: number
  cost: number
}

export interface CustomPriceResult {
  bottleSizeMl: BottleSizeMl
  concentration: ConcentrationCode
  oilRatio: number
  basePackagePrice: number
  totalEssenceMl: number
  layers: {
    top: LayerPriceBreakdown
    middle: LayerPriceBreakdown
    base: LayerPriceBreakdown
  }
  essenceCost: number
  rawPrice: number
  finalPrice: number
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`
}

export function formatLayerLabel(layer: NoteLayer, variant: 'short' | 'full' = 'full'): string {
  if (variant === 'short') {
    if (layer === 'top') return 'TOP'
    if (layer === 'middle') return 'HEART'
    return 'BASE'
  }
  if (layer === 'top') return 'Top Note'
  if (layer === 'middle') return 'Heart Note'
  return 'Base Note'
}

export function formatConcentrationTag(concentration: string): string {
  const match = PRICING_CONFIG.concentrations.find(
    (c) => c.code.toLowerCase() === concentration.trim().toLowerCase(),
  )
  if (!match) return concentration
  return `${match.code} ${Math.round(match.oilRatio * 100)}%`
}

export function getNoteById(notes: PerfumeNote[], id: string): PerfumeNote | undefined {
  return notes.find((note) => note.id === id)
}

/**
 * Defensively resolves a note's `bestPairings` against the live notes list,
 * ignoring any broken or unknown note IDs so UI lookups never crash.
 */
export function getValidPairings(notes: PerfumeNote[], note: PerfumeNote): PerfumeNote[] {
  const map = new Map(notes.map((item) => [item.id, item]))
  return note.bestPairings
    .map((pairingId) => map.get(pairingId))
    .filter((item): item is PerfumeNote => Boolean(item))
}

/**
 * Pure Dynamic Pricing Engine (PRD 2.1 D):
 *   totalEssenceMl = bottleSizeMl * concentration.oilRatio
 *   noteMl(i)      = totalEssenceMl * (notePercentage(i) / 100)
 *   essenceCost    = sum(noteMl(i) * note(i).pricePerMl)
 *   rawPrice       = basePackagePrice(bottleSizeMl) + essenceCost
 *   finalPrice     = Math.round(rawPrice / 500) * 500
 */
export function calculateCustomPrice(params: {
  bottleSizeMl: BottleSizeMl
  concentration: ConcentrationCode
  composition: BlendComposition
  notes: PerfumeNote[]
  /** Live base bottle pricing from StoreData. Defaults to the seed config. */
  bottleSizes?: BottleSizeConfig[]
}): CustomPriceResult {
  const { bottleSizeMl, concentration, composition, notes } = params
  const sizes = params.bottleSizes?.length ? params.bottleSizes : PRICING_CONFIG.bottleSizes
  const bottleCfg =
    sizes.find((b) => b.sizeMl === bottleSizeMl) ??
    PRICING_CONFIG.bottleSizes.find((b) => b.sizeMl === bottleSizeMl) ??
    sizes[1] ??
    PRICING_CONFIG.bottleSizes[1]
  const concCfg =
    PRICING_CONFIG.concentrations.find((c) => c.code === concentration) ??
    PRICING_CONFIG.concentrations[1]

  const totalEssenceMl = bottleSizeMl * concCfg.oilRatio

  const computeLayer = (layer: NoteLayer): LayerPriceBreakdown => {
    const slot = composition[layer]
    const note = getNoteById(notes, slot.noteId)
    const pricePerMl = note ? note.pricePerMl : PRICING_CONFIG.tiers.essential.pricePerMl
    const ml = totalEssenceMl * (slot.pct / 100)
    const cost = ml * pricePerMl
    return {
      noteId: slot.noteId,
      noteName: note?.name ?? slot.noteId,
      pct: slot.pct,
      ml,
      pricePerMl,
      cost,
    }
  }

  const top = computeLayer('top')
  const middle = computeLayer('middle')
  const base = computeLayer('base')

  const essenceCost = top.cost + middle.cost + base.cost
  const rawPrice = bottleCfg.basePrice + essenceCost
  const step = PRICING_CONFIG.roundingStep
  const finalPrice = Math.round(rawPrice / step) * step

  return {
    bottleSizeMl,
    concentration,
    oilRatio: concCfg.oilRatio,
    basePackagePrice: bottleCfg.basePrice,
    totalEssenceMl,
    layers: { top, middle, base },
    essenceCost,
    rawPrice,
    finalPrice,
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/**
 * Auto-normalizes 3-layer pyramid percentages so:
 * - top is in [15, 40]
 * - middle is in [20, 50]
 * - base is in [20, 50]
 * - top + middle + base === 100 (strict integer sum)
 */
export function normalizePyramid(
  current: PyramidPercentages,
  changedLayer: NoteLayer,
  rawValue: number,
): PyramidPercentages {
  const limits = PRICING_CONFIG.pyramidGuardrails
  const others = (['top', 'middle', 'base'] as NoteLayer[]).filter((l) => l !== changedLayer)
  const [layerA, layerB] = others

  const minSumOthers = limits[layerA].min + limits[layerB].min
  const maxSumOthers = limits[layerA].max + limits[layerB].max

  // Ensure changedLayer leaves a feasible remainder for the other two layers
  const effectiveMin = Math.max(limits[changedLayer].min, 100 - maxSumOthers)
  const effectiveMax = Math.min(limits[changedLayer].max, 100 - minSumOthers)
  const lockedVal = clamp(Math.round(rawValue), effectiveMin, effectiveMax)
  const remainder = 100 - lockedVal

  const curA = Math.max(1, current[layerA])
  const curB = Math.max(1, current[layerB])
  const curSum = curA + curB

  let nextA = Math.round((curA / curSum) * remainder)
  let nextB = remainder - nextA

  // Clamp A and push overflow to B
  if (nextA < limits[layerA].min) {
    nextA = limits[layerA].min
    nextB = remainder - nextA
  } else if (nextA > limits[layerA].max) {
    nextA = limits[layerA].max
    nextB = remainder - nextA
  }

  // Clamp B and push overflow back to A
  if (nextB < limits[layerB].min) {
    nextB = limits[layerB].min
    nextA = remainder - nextB
  } else if (nextB > limits[layerB].max) {
    nextB = limits[layerB].max
    nextA = remainder - nextB
  }

  return {
    ...current,
    [changedLayer]: lockedVal,
    [layerA]: nextA,
    [layerB]: nextB,
  }
}

export function getBlendUnavailableNotes(
  composition: BlendComposition,
  notes: PerfumeNote[],
): PerfumeNote[] {
  const ids = [composition.top.noteId, composition.middle.noteId, composition.base.noteId]
  return ids
    .map((id) => getNoteById(notes, id))
    .filter((note): note is PerfumeNote => note !== undefined && !note.inStock)
}
