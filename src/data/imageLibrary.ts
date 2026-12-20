export interface LocalImageOption {
  path: string
  label: string
}

/** Images shipped in /public. Product images are stored as these paths or as a URL. */
export const LOCAL_IMAGES: LocalImageOption[] = [
  { path: 'images/catalog/perfume-closeup.jpg', label: 'Katalog: perfume-closeup' },
  { path: 'images/catalog/perfume-studio.jpg', label: 'Katalog: perfume-studio' },
  { path: 'images/collections/1653085.jpg', label: 'Koleksi: 1653085' },
  { path: 'images/collections/30990129.jpg', label: 'Koleksi: 30990129' },
  { path: 'images/collections/33711974.jpg', label: 'Koleksi: 33711974' },
  { path: 'images/collections/7814722.jpg', label: 'Koleksi: 7814722' },
  { path: 'images/collections/9202849.jpg', label: 'Koleksi: 9202849' },
  { path: 'images/hero_atelier.webp', label: 'Hero Atelier' },
]
