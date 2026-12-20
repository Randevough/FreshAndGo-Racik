import type {
  CommunityBlend,
  Order,
  PerfumeNote,
  Product,
  PromoCode,
  ShippingOption,
} from '../types'

export type QueueTab =
  | 'orders'
  | 'catalog-products'
  | 'catalog-notes'
  | 'promo-codes'
  | 'promo-shipping'
  | 'community'

export interface QueueItem {
  id: string
  tab: QueueTab
  /** Filter key the target module understands (see each module's FILTERS). */
  filter: string
  title: string
  detail: string
  count: number
  /** Blocking items sort first. */
  urgent: boolean
}

export interface QueueInput {
  orders: Order[]
  notes: PerfumeNote[]
  promoCodes: PromoCode[]
  communityBlends: CommunityBlend[]
  products: Product[]
  shippingOptions: ShippingOption[]
}

/** Things that need an admin decision, each with the tab and filter that resolves it. */
export function buildActionQueue(input: QueueInput): QueueItem[] {
  const items: QueueItem[] = []

  const activeCouriers = input.shippingOptions.filter((s) => s.active !== false && !s.archived)
  if (activeCouriers.length === 0) {
    items.push({
      id: 'no-courier',
      tab: 'promo-shipping',
      filter: 'all',
      title: 'Tidak ada kurir aktif',
      detail: 'Checkout tidak bisa dibayar sampai satu kurir diaktifkan.',
      count: 1,
      urgent: true,
    })
  }

  const paid = input.orders.filter((o) => o.status === 'Paid').length
  if (paid > 0) {
    items.push({
      id: 'paid-orders',
      tab: 'orders',
      filter: 'Paid',
      title: 'Pesanan menunggu diproses',
      detail: `${paid} pesanan sudah dibayar dan belum masuk tahap Lab.`,
      count: paid,
      urgent: true,
    })
  }

  const soldOut = input.notes.filter((n) => !n.archived && !n.inStock).length
  if (soldOut > 0) {
    items.push({
      id: 'soldout-notes',
      tab: 'catalog-notes',
      filter: 'soldout',
      title: 'Bibit habis',
      detail: `${soldOut} bibit ditandai habis dan tidak bisa dipilih di Scent Lab.`,
      count: soldOut,
      urgent: false,
    })
  }

  const drafts = input.products.filter((p) => !p.published && !p.archived).length
  if (drafts > 0) {
    items.push({
      id: 'draft-products',
      tab: 'catalog-products',
      filter: 'draft',
      title: 'Parfum masih draf',
      detail: `${drafts} parfum belum tayang di Katalog.`,
      count: drafts,
      urgent: false,
    })
  }

  const inactivePromos = input.promoCodes.filter((p) => !p.active && !p.archived).length
  if (inactivePromos > 0) {
    items.push({
      id: 'inactive-promos',
      tab: 'promo-codes',
      filter: 'inactive',
      title: 'Promo nonaktif',
      detail: `${inactivePromos} kode promo tidak bisa dipakai pelanggan.`,
      count: inactivePromos,
      urgent: false,
    })
  }

  const hidden = input.communityBlends.filter((b) => b.hidden).length
  if (hidden > 0) {
    items.push({
      id: 'hidden-blends',
      tab: 'community',
      filter: 'hidden',
      title: 'Resep disembunyikan',
      detail: `${hidden} resep komunitas tidak tampil di toko.`,
      count: hidden,
      urgent: false,
    })
  }

  return items.sort((a, b) => Number(b.urgent) - Number(a.urgent))
}

/** Accepts a deep-link filter only when the target module knows it. */
export function pickFilter<T extends string>(
  raw: string | null | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  return allowed.find((a) => a === raw) ?? fallback
}
