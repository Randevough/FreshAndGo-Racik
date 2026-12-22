import {
  CONCENTRATION_LIST,
  GENDER_LIST,
  OCCASION_LIST,
  PRODUCTS,
  SCENT_FAMILIES,
} from '../data/products'
import {
  PRICING_CONFIG,
  SEED_COMMUNITY_BLENDS,
  SEED_NOTES,
  SEED_PROMO_CODES,
  SHIPPING_OPTIONS,
} from '../data/seed'
import { DEFAULT_STOREFRONT } from './storefront'
import type {
  BottleSizeConfig,
  CommunityBlend,
  Order,
  PerfumeNote,
  Product,
  PromoCode,
  ShippingOption,
  StorefrontSettings,
} from '../types'

/**
 * Hydration contract for localStorage.
 *
 * Stored data is authoritative: edits, archives and permanent deletes made in
 * Admin survive a reload. Seed data only fills (a) missing keys / invalid
 * payloads and (b) fields a stored record does not carry yet, so older stored
 * records keep working after the schema grows.
 */

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

const NOTE_LAYERS: PerfumeNote['layer'][] = ['top', 'middle', 'base']
const NOTE_TIERS: PerfumeNote['tier'][] = ['essential', 'artisan', 'reserve']
const BOTTLE_SIZES = [30, 50, 100]
const PRODUCT_BADGES: Product['badges'] = ['viral', 'new', 'best', 'selection', 'promo']

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}

function stringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  return value.filter((v): v is string => typeof v === 'string' && v.trim() !== '')
}
const PROMO_TYPES: PromoCode['type'][] = ['percent', 'fixed', 'shipping']
const PROMO_SCOPES: PromoCode['appliesTo'][] = ['all', 'custom', 'shipping']

export function hydrateNotes(stored: unknown): PerfumeNote[] {
  if (!Array.isArray(stored)) return structuredClone(SEED_NOTES)

  const seedById = new Map(SEED_NOTES.map((n) => [n.id, n]))
  const seen = new Set<string>()
  const result: PerfumeNote[] = []

  for (const entry of stored) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id) continue
    if (seen.has(entry.id)) continue
    const base = seedById.get(entry.id)
    const merged = { ...(base ? structuredClone(base) : {}), ...entry } as unknown as PerfumeNote

    if (typeof merged.name !== 'string' || !merged.name.trim()) continue
    if (!NOTE_LAYERS.includes(merged.layer)) continue
    if (!isFiniteNumber(merged.pricePerMl) || merged.pricePerMl <= 0) {
      if (!base) continue
      merged.pricePerMl = base.pricePerMl
    }
    if (typeof merged.inStock !== 'boolean') merged.inStock = base?.inStock ?? true
    if (typeof merged.colorHex !== 'string') merged.colorHex = base?.colorHex ?? '#B8B5AA'
    if (!Array.isArray(merged.occasions)) merged.occasions = base?.occasions ?? []
    if (!Array.isArray(merged.bestPairings)) merged.bestPairings = base?.bestPairings ?? []
    if (!NOTE_TIERS.includes(merged.tier)) merged.tier = base?.tier ?? 'essential'
    if (![1, 2, 3, 4, 5].includes(merged.intensity)) merged.intensity = base?.intensity ?? 3
    if (typeof merged.family !== 'string' || !merged.family) merged.family = base?.family ?? 'Fresh'
    merged.shortVibe = stringOr(merged.shortVibe, base?.shortVibe ?? '')
    merged.description = stringOr(merged.description, base?.description ?? '')
    // Always persist an explicit flag so seed defaults can never resurface.
    merged.archived = merged.archived === true

    seen.add(merged.id)
    result.push(merged)
  }

  // Scent Lab cannot work without notes: fall back to seed if nothing usable survives.
  return result.length > 0 ? result : structuredClone(SEED_NOTES)
}

export function hydratePromoCodes(stored: unknown): PromoCode[] {
  if (!Array.isArray(stored)) return structuredClone(SEED_PROMO_CODES)

  const seedByCode = new Map(SEED_PROMO_CODES.map((p) => [p.code.toUpperCase(), p]))
  const seen = new Set<string>()
  const result: PromoCode[] = []
  let bannerTaken = false

  for (const entry of stored) {
    if (!isRecord(entry) || typeof entry.code !== 'string') continue
    const code = entry.code.trim().toUpperCase()
    if (!code || seen.has(code)) continue

    const base = seedByCode.get(code)
    const raw = { ...(base ? structuredClone(base) : {}), ...entry, code } as unknown as UnknownRecord

    const type = PROMO_TYPES.includes(raw.type as PromoCode['type'])
      ? (raw.type as PromoCode['type'])
      : base?.type
    const value = isFiniteNumber(raw.value) && raw.value > 0 ? raw.value : base?.value
    if (!type || value === undefined) continue

    const minSubtotal =
      isFiniteNumber(raw.minSubtotal) && raw.minSubtotal >= 0
        ? raw.minSubtotal
        : (base?.minSubtotal ?? 0)
    const maxDiscount =
      isFiniteNumber(raw.maxDiscount) && raw.maxDiscount > 0
        ? raw.maxDiscount
        : (base?.maxDiscount ?? value)
    const appliesTo = PROMO_SCOPES.includes(raw.appliesTo as PromoCode['appliesTo'])
      ? (raw.appliesTo as PromoCode['appliesTo'])
      : (base?.appliesTo ?? (type === 'shipping' ? 'shipping' : 'all'))

    const promo: PromoCode = {
      code,
      description:
        typeof raw.description === 'string' && raw.description.trim()
          ? raw.description
          : `Promo ${code}`,
      type,
      value,
      minSubtotal,
      maxDiscount,
      appliesTo,
      active: typeof raw.active === 'boolean' ? raw.active : true,
    }

    // Optional fields keep explicit "cleared" values (0 / '') so an Admin edit that
    // removes them is not undone by seed defaults after the next reload.
    if (isFiniteNumber(raw.minBottles) && Number.isInteger(raw.minBottles) && raw.minBottles >= 0) {
      promo.minBottles = raw.minBottles
    }
    if (typeof raw.title === 'string') promo.title = raw.title
    if (typeof raw.benefit === 'string') promo.benefit = raw.benefit
    // Always persist explicit booleans: a missing key would let seed defaults resurface.
    promo.featured = raw.featured === true
    promo.archived = raw.archived === true
    if (promo.archived) promo.active = false
    promo.showInBanner = raw.showInBanner === true && !bannerTaken
    if (promo.showInBanner) bannerTaken = true

    seen.add(code)
    result.push(promo)
  }

  return result
}

/** Orders are historical snapshots: keep every well-formed record untouched. */
export function hydrateOrders(stored: unknown, fallback: Order[]): Order[] {
  if (!Array.isArray(stored)) return structuredClone(fallback)
  return stored
    .filter(
      (o): o is Order =>
        isRecord(o) &&
        typeof o.orderId === 'string' &&
        typeof o.status === 'string' &&
        Array.isArray(o.items),
    )
    .map((order) => {
      const next: Order = { ...order }
      if (next.receivedAt !== undefined && (typeof next.receivedAt !== 'string' || !Number.isFinite(Date.parse(next.receivedAt)))) {
        delete next.receivedAt
      }
      if (next.receivedBy !== undefined && next.receivedBy !== 'customer' && next.receivedBy !== 'admin') {
        delete next.receivedBy
      }
      return next
    })
}

export function hydrateProducts(stored: unknown): Product[] {
  if (!Array.isArray(stored)) return structuredClone(PRODUCTS)

  const seedById = new Map(PRODUCTS.map((p) => [p.id, p]))
  const seen = new Set<string>()
  const result: Product[] = []

  for (const entry of stored) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id) continue
    if (seen.has(entry.id)) continue
    const base = seedById.get(entry.id)
    const raw = { ...(base ? structuredClone(base) : {}), ...entry } as UnknownRecord

    const name = stringOr(raw.name, '').trim()
    if (!name) continue

    const variantsRaw = Array.isArray(raw.variants) ? raw.variants : []
    const sizes = new Set<number>()
    const variants: Product['variants'] = []
    for (const v of variantsRaw) {
      if (!isRecord(v) || !BOTTLE_SIZES.includes(v.sizeMl as number)) continue
      if (!isFiniteNumber(v.price) || v.price < 0 || sizes.has(v.sizeMl as number)) continue
      sizes.add(v.sizeMl as number)
      const variant: Product['variants'][number] = {
        id: typeof v.id === 'string' && v.id ? v.id : `${v.sizeMl}ml`,
        sizeMl: v.sizeMl as Product['variants'][number]['sizeMl'],
        price: v.price,
        available: typeof v.available === 'boolean' ? v.available : true,
      }
      if (isRecord(v.promo) && isFiniteNumber(v.promo.price)) {
        variant.promo = v.promo as unknown as NonNullable<Product['variants'][number]['promo']>
      }
      variants.push(variant)
    }
    if (variants.length === 0) {
      if (!base) continue
      variants.push(...structuredClone(base.variants))
    }

    const notes = isRecord(raw.notes) ? raw.notes : {}
    const colors = Array.isArray(raw.colors) && raw.colors.length >= 2 && raw.colors.every((c) => typeof c === 'string')
      ? ([raw.colors[0], raw.colors[1]] as [string, string])
      : (base?.colors ?? ['#B8B5AA', '#EFECE6'])

    const archived = raw.archived === true
    const product: Product = {
      id: entry.id,
      slug: stringOr(raw.slug, '') || entry.id,
      name,
      brand: stringOr(raw.brand, 'Fresh & Go Signature'),
      gender: GENDER_LIST.includes(raw.gender as never) ? (raw.gender as Product['gender']) : (base?.gender ?? 'Unisex'),
      family: SCENT_FAMILIES.includes(raw.family as never) ? (raw.family as Product['family']) : (base?.family ?? 'Fresh'),
      occasions: (stringList(raw.occasions) ?? base?.occasions ?? []).filter((o): o is Product['occasions'][number] =>
        OCCASION_LIST.includes(o as never),
      ),
      concentration: CONCENTRATION_LIST.includes(raw.concentration as never)
        ? (raw.concentration as Product['concentration'])
        : (base?.concentration ?? 'EDP'),
      badges: (stringList(raw.badges) ?? base?.badges ?? []).filter((b): b is Product['badges'][number] =>
        PRODUCT_BADGES.includes(b as never),
      ),
      desc: stringOr(raw.desc, base?.desc ?? ''),
      notes: {
        top: stringOr(notes.top, base?.notes.top ?? ''),
        middle: stringOr(notes.middle, base?.notes.middle ?? ''),
        base: stringOr(notes.base, base?.notes.base ?? ''),
      },
      accords: Array.isArray(raw.accords)
        ? raw.accords.filter(
            (a): a is { name: string; score: number } =>
              isRecord(a) && typeof a.name === 'string' && isFiniteNumber(a.score),
          )
        : (base?.accords ?? []),
      colors,
      variants,
      published: archived ? false : raw.published !== false,
      archived,
      createdAt: stringOr(raw.createdAt, base?.createdAt ?? new Date().toISOString()),
    }
    if (typeof raw.image === 'string') product.image = raw.image

    seen.add(product.id)
    result.push(product)
  }

  return result
}

export function hydrateBottleSizes(stored: unknown): BottleSizeConfig[] {
  const storedList = Array.isArray(stored) ? stored.filter(isRecord) : []
  return PRICING_CONFIG.bottleSizes.map((seed) => {
    const found = storedList.find((s) => s.sizeMl === seed.sizeMl)
    const price = found && isFiniteNumber(found.basePrice) && found.basePrice > 0 ? found.basePrice : seed.basePrice
    const label = found && typeof found.label === 'string' && found.label ? found.label : seed.label
    return { sizeMl: seed.sizeMl, label, basePrice: price }
  })
}

export function hydrateShippingOptions(stored: unknown): ShippingOption[] {
  if (!Array.isArray(stored)) return structuredClone(SHIPPING_OPTIONS)

  const seedById = new Map(SHIPPING_OPTIONS.map((s) => [s.id, s]))
  const seen = new Set<string>()
  const result: ShippingOption[] = []

  for (const entry of stored) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || seen.has(entry.id)) continue
    const base = seedById.get(entry.id)
    const raw = { ...(base ?? {}), ...entry } as UnknownRecord
    const courier = stringOr(raw.courier, '').trim()
    if (!courier || !isFiniteNumber(raw.cost) || raw.cost < 0) continue
    const archived = raw.archived === true
    seen.add(entry.id)
    result.push({
      id: entry.id,
      courier,
      eta: stringOr(raw.eta, ''),
      cost: raw.cost,
      active: archived ? false : raw.active !== false,
      archived,
    })
  }
  return result
}

export function hydrateStorefront(stored: unknown): StorefrontSettings {
  const d = DEFAULT_STOREFRONT
  const s = isRecord(stored) ? stored : {}
  const a = isRecord(s.announcement) ? s.announcement : {}
  const t = isRecord(s.atelier) ? s.atelier : {}
  const f = isRecord(s.freeShipping) ? s.freeShipping : {}
  return {
    announcement: {
      enabled: typeof a.enabled === 'boolean' ? a.enabled : d.announcement.enabled,
      text: stringOr(a.text, d.announcement.text),
    },
    atelier: {
      enabled: typeof t.enabled === 'boolean' ? t.enabled : d.atelier.enabled,
      eyebrow: stringOr(t.eyebrow, d.atelier.eyebrow),
      title: stringOr(t.title, d.atelier.title),
      description: stringOr(t.description, d.atelier.description),
    },
    freeShipping: {
      enabled: typeof f.enabled === 'boolean' ? f.enabled : d.freeShipping.enabled,
      progressCopy: stringOr(f.progressCopy, d.freeShipping.progressCopy) || d.freeShipping.progressCopy,
      metCopy: stringOr(f.metCopy, d.freeShipping.metCopy) || d.freeShipping.metCopy,
    },
  }
}

export function hydrateCommunityBlends(stored: unknown): CommunityBlend[] {
  if (!Array.isArray(stored)) return structuredClone(SEED_COMMUNITY_BLENDS)

  const seedById = new Map(SEED_COMMUNITY_BLENDS.map((b) => [b.id, b]))
  const seen = new Set<string>()
  const result: CommunityBlend[] = []
  const validSlot = (s: unknown) => isRecord(s) && typeof s.noteId === 'string' && isFiniteNumber(s.pct)

  for (const entry of stored) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || seen.has(entry.id)) continue
    const base = seedById.get(entry.id)
    const raw = { ...(base ? structuredClone(base) : {}), ...entry } as UnknownRecord
    const comp = raw.composition
    if (
      typeof raw.name !== 'string' ||
      typeof raw.creatorId !== 'string' ||
      !isRecord(comp) ||
      !validSlot(comp.top) ||
      !validSlot(comp.middle) ||
      !validSlot(comp.base)
    ) {
      continue
    }
    const blend = raw as unknown as CommunityBlend
    if (!Array.isArray(blend.likedBy)) blend.likedBy = []
    if (!isFiniteNumber(blend.likes)) blend.likes = blend.likedBy.length
    if (!isFiniteNumber(blend.purchaseCount)) blend.purchaseCount = 0
    if (!BOTTLE_SIZES.includes(blend.recommendedSize)) blend.recommendedSize = 50
    if (!CONCENTRATION_LIST.includes(blend.recommendedConcentration as never)) blend.recommendedConcentration = 'EDP'
    if (!OCCASION_LIST.includes(blend.occasion as never)) blend.occasion = 'Daily'
    if (!SCENT_FAMILIES.includes(blend.dominantFamily as never)) blend.dominantFamily = 'Fresh'
    blend.creatorHandle = stringOr(blend.creatorHandle, '')
    blend.description = stringOr(blend.description, '')
    blend.isRemix = blend.isRemix === true
    if (blend.remixedFrom === undefined) blend.remixedFrom = null
    blend.createdAt = stringOr(blend.createdAt, new Date().toISOString())
    blend.hidden = blend.hidden === true
    blend.featured = blend.featured === true

    seen.add(blend.id)
    result.push(blend)
  }
  return result
}
