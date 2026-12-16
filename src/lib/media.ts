import heroAtelierImg from '../assets/images/hero_atelier.webp'
import perfumeCloseupImg from '../assets/images/catalog/perfume-closeup.jpg'
import perfumeStudioImg from '../assets/images/catalog/perfume-studio.jpg'
import col1653085Img from '../assets/images/collections/1653085.jpg'
import col30990129Img from '../assets/images/collections/30990129.jpg'
import col33711974Img from '../assets/images/collections/33711974.jpg'
import col7814722Img from '../assets/images/collections/7814722.jpg'
import col9202849Img from '../assets/images/collections/9202849.jpg'
import { assetUrl } from './assets'
import type { Product } from '../types'

export const HERO_ATELIER_IMG = heroAtelierImg

const SIGNATURE_PHOTO_MAP: Record<string, string> = {
  'sahara-oud': col30990129Img,
  'melati-senja': perfumeStudioImg,
  'kopi-karamel': col7814722Img,
  'laut-pagi': perfumeCloseupImg,
  'amber-rindu': col33711974Img,
  'peach-ceria': col9202849Img,
  'cendana-malam': col1653085Img,
  'vanila-sutra': perfumeStudioImg,
  'jeruk-bali': col9202849Img,
  'mawar-embun': col33711974Img,
  'kayu-hujan': col1653085Img,
  'musk-awan': perfumeCloseupImg,
}

export function resolveProductImage(product: Product): {
  src: string
  illustrative: boolean
} {
  if (product.image) {
    return { src: assetUrl(product.image), illustrative: false }
  }
  const mapped = SIGNATURE_PHOTO_MAP[product.id]
  if (mapped) {
    return { src: mapped, illustrative: true }
  }
  return {
    src: product.gender === 'Wanita' ? perfumeStudioImg : perfumeCloseupImg,
    illustrative: true,
  }
}
