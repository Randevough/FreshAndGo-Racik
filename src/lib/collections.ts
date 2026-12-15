import type { Product } from '../types'

export const COLLECTIONS = [
  { key: 'viral', title: 'Viral', description: 'Aroma yang sedang ramai dibicarakan', caption: 'Pilihan tren', letter: 'V' },
  { key: 'new', title: 'New Arrival', description: 'Tambahan terbaru di koleksi Signature', caption: 'Baru di katalog', letter: 'N' },
  { key: 'best', title: 'Best Seller', description: 'Pilihan favorit untuk harian dan acara spesial', caption: 'Pilihan populer', letter: 'B' },
  { key: 'selection', title: 'Selection', description: 'Kurasi aroma berkarakter mewah dan tahan lama', caption: 'Kurasi aroma', letter: 'S' },
] as const

export function matchesCollection(product: Product, key: string) {
  if (!product.published) return false
  return product.badges.some((badge) => badge === key)
}
