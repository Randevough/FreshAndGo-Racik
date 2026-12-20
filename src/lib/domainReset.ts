import { getSeedSnapshot } from './storage'
import type { SnapshotData, SnapshotKey } from './snapshot'

export type ResetDomain = 'products' | 'notes' | 'promos' | 'shipping' | 'storefront' | 'community'

export interface ResetDomainInfo {
  key: ResetDomain
  label: string
  /** Snapshot keys this domain owns. */
  keys: SnapshotKey[]
  impact: (seed: SnapshotData) => string
}

export const RESET_DOMAINS: ResetDomainInfo[] = [
  {
    key: 'products',
    label: 'Katalog Parfum',
    keys: ['products'],
    impact: (s) =>
      `Daftar parfum kembali ke ${s.products.length} parfum bawaan. Parfum baru dan semua editan hilang. Item Cart yang tidak cocok dilepas.`,
  },
  {
    key: 'notes',
    label: 'Bibit & Harga Botol',
    keys: ['notes', 'bottleSizes'],
    impact: (s) =>
      `Bibit kembali ke ${s.notes.length} bibit bawaan beserta harga, stok, dan status aktifnya. Harga dasar botol 30, 50, dan 100 ml kembali ke awal. Bibit baru hilang.`,
  },
  {
    key: 'promos',
    label: 'Kode Promo',
    keys: ['promoCodes'],
    impact: (s) =>
      `Kode promo kembali ke ${s.promoCodes.length} promo bawaan. Promo buatan, editan, dan arsip hilang. Kode promo di Cart dilepas jika sudah tidak ada.`,
  },
  {
    key: 'shipping',
    label: 'Pengiriman',
    keys: ['shippingOptions'],
    impact: (s) =>
      `Kurir kembali ke ${s.shippingOptions.length} kurir bawaan lengkap dengan tarif dan estimasi awal. Pesanan lama tetap menyimpan kurir yang dipakai.`,
  },
  {
    key: 'storefront',
    label: 'Banner & Teks',
    keys: ['storefront'],
    impact: () =>
      'Banner atas, teks Penawaran Atelier, dan teks bar Gratis Ongkir kembali ke teks bawaan. Ambang Gratis Ongkir mengikuti Kode Promo dan tidak ikut berubah.',
  },
  {
    key: 'community',
    label: 'Komunitas',
    keys: ['communityBlends'],
    impact: (s) =>
      `Resep kembali ke ${s.communityBlends.length} resep bawaan. Resep buatan pelanggan, suka, serta status sembunyi dan unggulan hilang. Pesanan lama tidak berubah.`,
  },
]

export function getResetDomain(key: ResetDomain): ResetDomainInfo {
  const found = RESET_DOMAINS.find((d) => d.key === key)
  if (!found) throw new Error(`Unknown reset domain: ${key}`)
  return found
}

/** Fresh seed values for exactly the keys a domain owns. */
export function getDomainSeed(key: ResetDomain): Partial<SnapshotData> {
  const seed = getSeedSnapshot() as unknown as SnapshotData
  const info = getResetDomain(key)
  const result: Partial<SnapshotData> = {}
  for (const k of info.keys) {
    ;(result as Record<string, unknown>)[k] = seed[k]
  }
  return result
}

export function getSeedForImpact(): SnapshotData {
  return getSeedSnapshot() as unknown as SnapshotData
}
