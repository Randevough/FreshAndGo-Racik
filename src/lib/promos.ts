import { formatRupiah } from './scentPricing'
import type { PromoCode, UnifiedCartItem } from '../types'

/**
 * Single source of truth for promo rules. Every surface (Beranda, banner,
 * free-shipping bar, Cart, Checkout, Admin preview) reads the live StoreData
 * promo list through these helpers, so Admin edits apply everywhere at once.
 */

export interface PromoCartContext {
  subtotal: number
  customSubtotal: number
  bottleCount: number
  customBottleCount: number
}

export type PromoEligibilityStatus =
  | 'eligible'
  | 'inactive'
  | 'wrong-scope'
  | 'below-minimum'

export interface PromoEligibility {
  status: PromoEligibilityStatus
  eligible: boolean
  /** Remaining subtotal needed (0 when the minimum is met or not applicable). */
  shortfall: number
  reason: string | null
}

export interface PromoApplication {
  productDiscount: number
  shippingDiscount: number
}

export function buildPromoCartContext(items: UnifiedCartItem[]): PromoCartContext {
  let subtotal = 0
  let customSubtotal = 0
  let bottleCount = 0
  let customBottleCount = 0
  for (const item of items) {
    const line = Math.round(item.unitPrice) * item.quantity
    subtotal += line
    bottleCount += item.quantity
    if (item.type === 'custom') {
      customSubtotal += line
      customBottleCount += item.quantity
    }
  }
  return { subtotal, customSubtotal, bottleCount, customBottleCount }
}

export function isPromoLive(promo: PromoCode): boolean {
  return promo.active && !promo.archived
}

export function getLivePromos(promos: PromoCode[]): PromoCode[] {
  return promos.filter(isPromoLive)
}

export function isShippingPromo(promo: PromoCode): boolean {
  return promo.appliesTo === 'shipping' || promo.type === 'shipping'
}

function meetsMinimum(
  promo: PromoCode,
  scopeSubtotal: number,
  scopeBottles: number,
): boolean {
  if (scopeSubtotal >= promo.minSubtotal) return true
  return !!promo.minBottles && promo.minBottles > 0 && scopeBottles >= promo.minBottles
}

export function getPromoEligibility(
  promo: PromoCode,
  ctx: PromoCartContext,
): PromoEligibility {
  if (!isPromoLive(promo)) {
    return {
      status: 'inactive',
      eligible: false,
      shortfall: 0,
      reason: `Kode promo "${promo.code}" sedang tidak aktif.`,
    }
  }

  if (promo.appliesTo === 'custom') {
    if (ctx.customSubtotal <= 0) {
      return {
        status: 'wrong-scope',
        eligible: false,
        shortfall: 0,
        reason: `Kode "${promo.code}" hanya berlaku untuk item Custom Scent Lab.`,
      }
    }
    if (!meetsMinimum(promo, ctx.customSubtotal, ctx.customBottleCount)) {
      return {
        status: 'below-minimum',
        eligible: false,
        shortfall: Math.max(0, promo.minSubtotal - ctx.customSubtotal),
        reason: `Minimal subtotal Custom Scent Lab ${formatRupiah(promo.minSubtotal)} untuk kode "${promo.code}".`,
      }
    }
    return { status: 'eligible', eligible: true, shortfall: 0, reason: null }
  }

  if (!meetsMinimum(promo, ctx.subtotal, ctx.bottleCount)) {
    const bottleHint = promo.minBottles ? ` atau ${promo.minBottles} botol` : ''
    return {
      status: 'below-minimum',
      eligible: false,
      shortfall: Math.max(0, promo.minSubtotal - ctx.subtotal),
      reason: `Minimal belanja ${formatRupiah(promo.minSubtotal)}${bottleHint} untuk kode "${promo.code}".`,
    }
  }
  return { status: 'eligible', eligible: true, shortfall: 0, reason: null }
}

/** Discount math. Callers must check eligibility first. */
export function calculatePromoApplication(
  promo: PromoCode,
  ctx: PromoCartContext,
  shippingCost: number,
): PromoApplication {
  if (isShippingPromo(promo)) {
    return {
      productDiscount: 0,
      shippingDiscount: Math.max(0, Math.min(shippingCost, promo.maxDiscount, promo.value)),
    }
  }
  const base = promo.appliesTo === 'custom' ? ctx.customSubtotal : ctx.subtotal
  const raw = promo.type === 'percent' ? Math.floor((base * promo.value) / 100) : promo.value
  return {
    productDiscount: Math.max(0, Math.min(raw, promo.maxDiscount, base)),
    shippingDiscount: 0,
  }
}

// ---------------------------------------------------------------------------
// Storefront selectors
// ---------------------------------------------------------------------------

export function getFeaturedPromos(promos: PromoCode[], limit = 3): PromoCode[] {
  return getLivePromos(promos)
    .filter((p) => p.featured)
    .slice(0, limit)
}

export function getBannerPromo(promos: PromoCode[]): PromoCode | null {
  return getLivePromos(promos).find((p) => p.showInBanner) ?? null
}

/** Live free-shipping promo with the lowest threshold, used by the progress bar. */
export function getFreeShippingPromo(promos: PromoCode[]): PromoCode | null {
  const candidates = getLivePromos(promos)
    .filter((p) => isShippingPromo(p) && p.appliesTo !== 'custom')
    .sort((a, b) => a.minSubtotal - b.minSubtotal)
  return candidates[0] ?? null
}

// ---------------------------------------------------------------------------
// Copy helpers
// ---------------------------------------------------------------------------

export function formatRupiahShort(amount: number): string {
  if (amount >= 1000 && amount % 1000 === 0) return `Rp ${amount / 1000}rb`
  return formatRupiah(amount)
}

export function getPromoFigure(promo: PromoCode): { figure: string; sub: string } {
  if (isShippingPromo(promo)) return { figure: 'Gratis', sub: 'Subsidi ongkir' }
  if (promo.type === 'percent') return { figure: `${promo.value}%`, sub: 'Potongan langsung' }
  return { figure: formatRupiahShort(promo.value), sub: 'Potongan langsung' }
}

export function getPromoTag(promo: PromoCode): string {
  if (isShippingPromo(promo)) return 'Gratis Ongkir'
  if (promo.appliesTo === 'custom') return 'Custom Scent Lab'
  return promo.type === 'percent' ? 'Diskon Persen' : 'Potongan Nominal'
}

export function getPromoTitle(promo: PromoCode): string {
  if (promo.title?.trim()) return promo.title.trim()
  if (isShippingPromo(promo)) return 'Gratis Ongkir'
  if (promo.type === 'percent') return `Diskon ${promo.value}%`
  return `Potongan ${formatRupiah(promo.value)}`
}

export function getPromoBenefit(promo: PromoCode): string {
  return promo.benefit?.trim() || promo.description
}

export function getPromoRequirement(promo: PromoCode): string {
  const parts: string[] = []
  if (promo.minSubtotal > 0) {
    parts.push(
      promo.minBottles
        ? `Min. ${promo.minBottles} botol atau belanja ${formatRupiah(promo.minSubtotal)}`
        : `Min. belanja ${formatRupiah(promo.minSubtotal)}`,
    )
  } else if (promo.minBottles) {
    parts.push(`Min. ${promo.minBottles} botol`)
  } else {
    parts.push('Tanpa minimal belanja')
  }
  if (promo.appliesTo === 'custom') parts.push('khusus Custom Scent Lab')
  if (promo.type === 'percent') parts.push(`maks. ${formatRupiah(promo.maxDiscount)}`)
  return parts.join(', ')
}

/** One sentence describing what the customer gets. Used by the Admin live preview. */
export function getPromoPreview(promo: PromoCode): string {
  const valid = (n: number) => (Number.isFinite(n) ? n : 0)
  const value = valid(promo.value)
  const max = valid(promo.maxDiscount)
  const min = valid(promo.minSubtotal)

  let benefit: string
  if (isShippingPromo(promo)) {
    const cap = max > 0 ? Math.min(value, max) : value
    benefit = `Pelanggan mendapat subsidi ongkir hingga ${formatRupiah(cap)}`
  } else if (promo.type === 'percent') {
    benefit = `Pelanggan hemat ${value}% (maks. ${formatRupiah(max)})`
  } else {
    benefit = `Pelanggan hemat ${formatRupiah(max > 0 ? Math.min(value, max) : value)}`
  }

  const scope = isShippingPromo(promo)
    ? 'pada biaya pengiriman'
    : promo.appliesTo === 'custom'
      ? 'untuk item Custom Scent Lab'
      : 'untuk seluruh belanja'

  const bottles = promo.minBottles ? ` atau min. ${promo.minBottles} botol` : ''
  const minimum =
    min > 0 || promo.minBottles
      ? ` dengan minimal belanja ${formatRupiah(min)}${bottles}`
      : ' tanpa minimal belanja'

  return `${benefit} ${scope}${minimum}.`
}

export function getPromoBannerText(promo: PromoCode): string {
  let lead: string
  if (isShippingPromo(promo)) lead = `Gratis ongkir hingga ${formatRupiah(promo.value)}`
  else if (promo.type === 'percent') lead = `Diskon ${promo.value}%`
  else lead = `Potongan ${formatRupiah(promo.value)}`

  const scope = promo.appliesTo === 'custom' ? ' untuk item Custom Scent Lab' : ''
  const min = promo.minSubtotal > 0 ? ` (min. ${formatRupiah(promo.minSubtotal)})` : ''
  return `${lead}${scope}${min} dengan kode`
}

// ---------------------------------------------------------------------------
// Admin input validation
// ---------------------------------------------------------------------------

export type PromoField = 'code' | 'value' | 'minSubtotal' | 'maxDiscount' | 'minBottles'

export interface PromoInput {
  code: string
  type: PromoCode['type']
  value: number
  minSubtotal: number
  maxDiscount: number
  minBottles?: number
}

export function validatePromoInput(
  input: PromoInput,
  existingCodes: string[],
  mode: 'create' | 'edit',
): Partial<Record<PromoField, string>> {
  const errors: Partial<Record<PromoField, string>> = {}
  const code = input.code.trim().toUpperCase()

  if (mode === 'create') {
    if (!code) errors.code = 'Kode promo wajib diisi.'
    else if (!/^[A-Z0-9_-]{3,20}$/.test(code)) {
      errors.code = 'Gunakan 3 sampai 20 huruf, angka, atau tanda hubung.'
    } else if (existingCodes.some((c) => c.toUpperCase() === code)) {
      errors.code = 'Kode promo sudah dipakai.'
    }
  }

  if (!Number.isFinite(input.value) || input.value <= 0) {
    errors.value = 'Nilai harus lebih dari 0.'
  } else if (input.type === 'percent' && input.value > 100) {
    errors.value = 'Persentase maksimal 100.'
  }

  if (!Number.isFinite(input.minSubtotal) || input.minSubtotal < 0) {
    errors.minSubtotal = 'Minimal belanja tidak boleh negatif.'
  }

  if (!Number.isFinite(input.maxDiscount) || input.maxDiscount <= 0) {
    errors.maxDiscount = 'Plafon harus lebih dari 0.'
  }

  if (
    input.minBottles !== undefined &&
    (!Number.isInteger(input.minBottles) || input.minBottles < 1 || input.minBottles > 99)
  ) {
    errors.minBottles = 'Isi bilangan bulat 1 sampai 99, atau kosongkan.'
  }

  return errors
}
