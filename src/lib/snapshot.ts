import {
  hydrateBottleSizes,
  hydrateCommunityBlends,
  hydrateNotes,
  hydrateOrders,
  hydrateProducts,
  hydratePromoCodes,
  hydrateShippingOptions,
  hydrateStorefront,
} from './hydrate'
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

export const SNAPSHOT_APP = 'fresh-and-go-admin'
export const SNAPSHOT_VERSION = 1
export const SNAPSHOT_MAX_CHARS = 2_000_000

export interface SnapshotData {
  products: Product[]
  notes: PerfumeNote[]
  bottleSizes: BottleSizeConfig[]
  promoCodes: PromoCode[]
  shippingOptions: ShippingOption[]
  storefront: StorefrontSettings
  communityBlends: CommunityBlend[]
  orders: Order[]
}

export type SnapshotKey = keyof SnapshotData

export const SNAPSHOT_KEYS: SnapshotKey[] = [
  'products',
  'notes',
  'bottleSizes',
  'promoCodes',
  'shippingOptions',
  'storefront',
  'communityBlends',
  'orders',
]

export const SNAPSHOT_LABELS: Record<SnapshotKey, string> = {
  products: 'Parfum',
  notes: 'Bibit',
  bottleSizes: 'Harga dasar botol',
  promoCodes: 'Kode promo',
  shippingOptions: 'Kurir',
  storefront: 'Banner & teks',
  communityBlends: 'Resep komunitas',
  orders: 'Pesanan',
}

export interface SnapshotFile {
  app: typeof SNAPSHOT_APP
  version: typeof SNAPSHOT_VERSION
  exportedAt: string
  data: SnapshotData
}

export function buildSnapshot(data: SnapshotData, now = new Date()): SnapshotFile {
  return {
    app: SNAPSHOT_APP,
    version: SNAPSHOT_VERSION,
    exportedAt: now.toISOString(),
    data: structuredClone(data),
  }
}

export function snapshotFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`
  return `fresh-and-go-admin-${stamp}.json`
}

export interface SnapshotCount {
  key: SnapshotKey
  label: string
  count: number | null
}

export type SnapshotCheck =
  | { ok: true; data: Partial<SnapshotData>; counts: SnapshotCount[] }
  | { ok: false; errors: string[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Strict import check. Hydrators repair fields and silently drop broken entries
 * for normal page loads; here any dropped entry is an error so a bad file is
 * rejected instead of half applied.
 */
export function validateSnapshot(raw: unknown): SnapshotCheck {
  const errors: string[] = []

  if (!isRecord(raw)) return { ok: false, errors: ['File harus berupa objek JSON.'] }
  if (raw.app !== SNAPSHOT_APP) {
    return { ok: false, errors: ['Bukan file ekspor Admin Fresh & Go (penanda aplikasi tidak cocok).'] }
  }
  if (raw.version !== SNAPSHOT_VERSION) {
    return {
      ok: false,
      errors: [`Versi file ${String(raw.version)} tidak didukung. Gunakan versi ${SNAPSHOT_VERSION}.`],
    }
  }
  if (!isRecord(raw.data)) return { ok: false, errors: ['Bagian "data" tidak ditemukan.'] }

  const input = raw.data
  const unknown = Object.keys(input).filter((k) => !SNAPSHOT_KEYS.includes(k as SnapshotKey))
  if (unknown.length > 0) errors.push(`Kunci tidak dikenal: ${unknown.join(', ')}.`)

  if (!SNAPSHOT_KEYS.some((k) => k in input)) errors.push('File tidak berisi data yang bisa diimpor.')

  const data: Partial<SnapshotData> = {}
  const counts: SnapshotCount[] = []

  const list = <T,>(key: SnapshotKey, hydrate: (value: unknown) => T[]): T[] | null => {
    const value = input[key]
    const label = SNAPSHOT_LABELS[key]
    if (!Array.isArray(value)) {
      errors.push(`${label}: harus berupa daftar.`)
      return null
    }
    const result = hydrate(value)
    if (result.length !== value.length) {
      const bad = Math.abs(value.length - result.length)
      errors.push(
        value.length === 0
          ? `${label}: daftar tidak boleh kosong.`
          : `${label}: ${bad} entri tidak valid atau duplikat.`,
      )
      return null
    }
    return result
  }

  if ('products' in input) {
    const products = list('products', hydrateProducts)
    if (products) {
      const slugs = products.map((p) => p.slug)
      if (new Set(slugs).size !== slugs.length) errors.push('Parfum: ada slug yang sama.')
      else {
        data.products = products
        counts.push({ key: 'products', label: SNAPSHOT_LABELS.products, count: products.length })
      }
    }
  }
  if ('notes' in input) {
    const notes = list('notes', hydrateNotes)
    if (notes) {
      data.notes = notes
      counts.push({ key: 'notes', label: SNAPSHOT_LABELS.notes, count: notes.length })
    }
  }
  if ('promoCodes' in input) {
    const promos = list('promoCodes', hydratePromoCodes)
    if (promos) {
      data.promoCodes = promos
      counts.push({ key: 'promoCodes', label: SNAPSHOT_LABELS.promoCodes, count: promos.length })
    }
  }
  if ('shippingOptions' in input) {
    const shipping = list('shippingOptions', hydrateShippingOptions)
    if (shipping) {
      data.shippingOptions = shipping
      counts.push({ key: 'shippingOptions', label: SNAPSHOT_LABELS.shippingOptions, count: shipping.length })
    }
  }
  if ('communityBlends' in input) {
    const blends = list('communityBlends', hydrateCommunityBlends)
    if (blends) {
      data.communityBlends = blends
      counts.push({ key: 'communityBlends', label: SNAPSHOT_LABELS.communityBlends, count: blends.length })
    }
  }
  if ('orders' in input) {
    const orders = list('orders', (v) => hydrateOrders(v, []))
    if (orders) {
      data.orders = orders
      counts.push({ key: 'orders', label: SNAPSHOT_LABELS.orders, count: orders.length })
    }
  }
  if ('bottleSizes' in input) {
    const value = input.bottleSizes
    const sizes = Array.isArray(value) ? value : null
    const valid =
      sizes !== null &&
      sizes.length === 3 &&
      [30, 50, 100].every((size) =>
        sizes.some(
          (s) =>
            isRecord(s) &&
            s.sizeMl === size &&
            typeof s.basePrice === 'number' &&
            Number.isFinite(s.basePrice) &&
            s.basePrice >= 1000,
        ),
      )
    if (!valid) {
      errors.push('Harga dasar botol: wajib memuat ukuran 30, 50, dan 100 ml dengan harga minimal Rp 1.000.')
    } else {
      data.bottleSizes = hydrateBottleSizes(value)
      counts.push({ key: 'bottleSizes', label: SNAPSHOT_LABELS.bottleSizes, count: 3 })
    }
  }
  if ('storefront' in input) {
    const value = input.storefront
    const parts = isRecord(value) ? [value.announcement, value.atelier, value.freeShipping] : []
    if (!isRecord(value) || parts.some((p) => p !== undefined && !isRecord(p))) {
      errors.push('Banner & teks: format pengaturan tidak valid.')
    } else {
      data.storefront = hydrateStorefront(value)
      counts.push({ key: 'storefront', label: SNAPSHOT_LABELS.storefront, count: null })
    }
  }

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, data, counts }
}

export function validateSnapshotText(text: string): SnapshotCheck {
  const trimmed = text.trim()
  if (!trimmed) return { ok: false, errors: ['Tempel isi file JSON atau pilih file terlebih dahulu.'] }
  if (trimmed.length > SNAPSHOT_MAX_CHARS) {
    return { ok: false, errors: ['File terlalu besar. Batas impor sekitar 2 MB.'] }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'format tidak dikenal'
    return { ok: false, errors: [`Bukan JSON yang valid: ${reason}`] }
  }
  return validateSnapshot(parsed)
}
