import { getVariantPrice } from './pricing'
import { calculateCustomPrice } from './scentPricing'
import type {
  BottleSizeConfig,
  CommunityBlend,
  PerfumeNote,
  Product,
  UnifiedCartItem,
} from '../types'

export interface CartSyncContext {
  products: Product[]
  notes: PerfumeNote[]
  bottleSizes: BottleSizeConfig[]
  blends: CommunityBlend[]
  now?: number
}

export interface CartSyncResult {
  items: UnifiedCartItem[]
  /** Names of items dropped because they are no longer sold. */
  removed: string[]
  changed: boolean
}

/**
 * Keeps the cart honest after Admin edits: signature items follow the live
 * product (price, name, availability), custom and community items follow live
 * note and base bottle pricing, and items whose product, variant or recipe is
 * gone, hidden or unpublished are dropped. Orders are never touched here.
 */
export function syncCartItems(items: UnifiedCartItem[], ctx: CartSyncContext): CartSyncResult {
  const next: UnifiedCartItem[] = []
  const removed: string[] = []
  let changed = false

  for (const item of items) {
    if (item.type === 'signature') {
      const product = ctx.products.find((p) => p.id === item.productId)
      const variant = product?.variants.find((v) => v.id === item.variantId)
      if (!product || !product.published || !variant || !variant.available) {
        removed.push(item.name)
        changed = true
        continue
      }
      const unitPrice = getVariantPrice(variant, ctx.now)
      const synced: UnifiedCartItem = {
        ...item,
        name: product.name,
        slug: product.slug,
        image: product.image,
        colors: product.colors,
        concentration: product.concentration,
        sizeMl: variant.sizeMl,
        unitPrice,
      }
      if (
        synced.unitPrice !== item.unitPrice ||
        synced.name !== item.name ||
        synced.slug !== item.slug ||
        synced.image !== item.image ||
        synced.concentration !== item.concentration
      ) {
        changed = true
        next.push(synced)
      } else {
        next.push(item)
      }
      continue
    }

    if (item.type === 'community' && item.blendId) {
      const blend = ctx.blends.find((b) => b.id === item.blendId)
      if (!blend || blend.hidden) {
        removed.push(item.name)
        changed = true
        continue
      }
    }

    const comp = item.composition
    const resolvable =
      comp &&
      [comp.top, comp.middle, comp.base].every((slot) => ctx.notes.some((n) => n.id === slot.noteId))
    if (!comp || !resolvable) {
      next.push(item)
      continue
    }

    const { finalPrice } = calculateCustomPrice({
      bottleSizeMl: item.sizeMl,
      concentration: item.concentration,
      composition: {
        top: { noteId: comp.top.noteId, pct: comp.top.pct },
        middle: { noteId: comp.middle.noteId, pct: comp.middle.pct },
        base: { noteId: comp.base.noteId, pct: comp.base.pct },
      },
      notes: ctx.notes,
      bottleSizes: ctx.bottleSizes,
    })
    if (finalPrice !== item.unitPrice) {
      changed = true
      next.push({ ...item, unitPrice: finalPrice })
    } else {
      next.push(item)
    }
  }

  return { items: next, removed, changed }
}
