import { PRICING_CONFIG } from '../data/seed'
import {
  buildPromoCartContext,
  calculatePromoApplication,
  getPromoEligibility,
} from './promos'
import type {
  BlendComposition,
  PromoCode,
  UnifiedCartItem,
} from '../types'

export interface PromoValidationResult {
  valid: boolean
  promo: PromoCode | null
  productDiscount: number
  shippingDiscount: number
  error: string | null
}

export interface CheckoutTotals {
  subtotal: number
  customSubtotal: number
  promoDiscount: number
  shippingDiscount: number
  appliedPromo: PromoCode | null
  promoError: string | null
  creditEligible: boolean
  maxCreatorCredit: number
  creatorCreditUsed: number
  shippingCost: number
  effectiveShippingCost: number
  grandTotal: number
}

export interface RemixValidationResult {
  valid: boolean
  hasNoteChange: boolean
  maxPctDelta: number
  reason: string | null
}

export function calculateSubtotal(items: UnifiedCartItem[]): number {
  return items.reduce((sum, item) => sum + Math.round(item.unitPrice) * item.quantity, 0)
}

export function calculateCustomSubtotal(items: UnifiedCartItem[]): number {
  return items
    .filter((item) => item.type === 'custom')
    .reduce((sum, item) => sum + Math.round(item.unitPrice) * item.quantity, 0)
}

export function validatePromoCode(
  rawCode: string,
  promoCodes: PromoCode[],
  items: UnifiedCartItem[],
  shippingCost = 0,
): PromoValidationResult {
  const code = rawCode.trim().toUpperCase()
  const none = { valid: false, promo: null, productDiscount: 0, shippingDiscount: 0 }
  if (!code) return { ...none, error: null }

  const promo = promoCodes.find((p) => p.code.toUpperCase() === code)
  if (!promo) return { ...none, error: `Kode promo "${code}" tidak ditemukan.` }

  const ctx = buildPromoCartContext(items)
  const eligibility = getPromoEligibility(promo, ctx)
  if (!eligibility.eligible) return { ...none, error: eligibility.reason }

  const { productDiscount, shippingDiscount } = calculatePromoApplication(promo, ctx, shippingCost)
  return { valid: true, promo, productDiscount, shippingDiscount, error: null }
}

/**
 * Anti-Abuse Creator Credit Rules (PRD 2.6):
 * - Min subtotal Rp 150.000
 * - Max 30% of subtotal
 */
export function calculateMaxCreatorCredit(userCredit: number, subtotal: number): {
  eligible: boolean
  maxUsable: number
} {
  const rules = PRICING_CONFIG.creatorRewardRules
  if (userCredit <= 0 || subtotal < rules.minSubtotalToRedeem) {
    return { eligible: false, maxUsable: 0 }
  }
  const cap = Math.floor(subtotal * rules.maxRedeemPercentOfSubtotal)
  return { eligible: true, maxUsable: Math.min(userCredit, cap) }
}

export function calculateCheckoutTotals(params: {
  items: UnifiedCartItem[]
  shippingCost: number
  promoCode: string
  promoCodes: PromoCode[]
  useCreatorCredit: boolean
  userCredit: number
}): CheckoutTotals {
  const subtotal = calculateSubtotal(params.items)
  const customSubtotal = calculateCustomSubtotal(params.items)

  const promoResult = validatePromoCode(
    params.promoCode,
    params.promoCodes,
    params.items,
    params.shippingCost,
  )

  const creditCheck = calculateMaxCreatorCredit(params.userCredit, subtotal)
  const creatorCreditUsed = params.useCreatorCredit && creditCheck.eligible ? creditCheck.maxUsable : 0
  const effectiveShippingCost = Math.max(0, params.shippingCost - promoResult.shippingDiscount)
  const grandTotal = Math.max(
    0,
    subtotal - promoResult.productDiscount - creatorCreditUsed + effectiveShippingCost,
  )

  return {
    subtotal,
    customSubtotal,
    promoDiscount: promoResult.productDiscount,
    shippingDiscount: promoResult.shippingDiscount,
    appliedPromo: promoResult.valid ? promoResult.promo : null,
    promoError: promoResult.error,
    creditEligible: creditCheck.eligible,
    maxCreatorCredit: creditCheck.maxUsable,
    creatorCreditUsed,
    shippingCost: params.shippingCost,
    effectiveShippingCost,
    grandTotal,
  }
}

/**
 * Anti-Abuse No Self-Purchase Reward (PRD 2.6 Guardrail 3):
 * Awards +Rp 10.000 x qty per community blend bottle ONLY if item.creatorId !== buyerUserId.
 */
export function calculateCreatorRewards(
  items: UnifiedCartItem[],
  buyerUserId: string,
): Record<string, number> {
  const rewards: Record<string, number> = {}
  const perBottle = PRICING_CONFIG.creatorRewardRules.rewardPerBottle

  for (const item of items) {
    if (item.type !== 'community' || !item.creatorId) continue
    if (!PRICING_CONFIG.creatorRewardRules.allowSelfPurchaseReward && item.creatorId === buyerUserId) {
      continue
    }
    rewards[item.creatorId] = (rewards[item.creatorId] ?? 0) + perBottle * item.quantity
  }

  return rewards
}

/**
 * Anti-Copycat Remix Guardrail (PRD 2.2 D):
 * Must change at least 1 note OR shift at least 15% on any layer.
 */
export function validateRemixComposition(
  original: BlendComposition,
  next: BlendComposition,
): RemixValidationResult {
  const minShift = PRICING_CONFIG.creatorRewardRules.remixMinPercentShift
  const hasNoteChange =
    original.top.noteId !== next.top.noteId ||
    original.middle.noteId !== next.middle.noteId ||
    original.base.noteId !== next.base.noteId

  const maxPctDelta = Math.max(
    Math.abs(next.top.pct - original.top.pct),
    Math.abs(next.middle.pct - original.middle.pct),
    Math.abs(next.base.pct - original.base.pct),
  )

  const valid = hasNoteChange || maxPctDelta >= minShift
  return {
    valid,
    hasNoteChange,
    maxPctDelta,
    reason: valid
      ? null
      : `Untuk publish hasil Remix, ubah minimal 1 aroma note ATAU geser komposisi minimal ${minShift}% agar racikanmu punya ciri khas sendiri.`,
  }
}
