export type FieldErrors<K extends string> = Partial<Record<K, string>>

export const MIN_NOTE_PRICE_PER_ML = 1000
export const MIN_BOTTLE_BASE_PRICE = 1000

const IMAGE_PATTERN = /^(https?:\/\/\S+|\/?images\/\S+)$/i

export type ProductField = 'name' | 'brand' | 'variants' | 'image'

export function validateProductInput(input: {
  name: string
  brand: string
  variants: Array<{ sizeMl: number; price: number }>
  image: string
}): FieldErrors<ProductField> {
  const errors: FieldErrors<ProductField> = {}
  if (!input.name.trim()) errors.name = 'Nama parfum wajib diisi.'
  else if (input.name.trim().length > 60) errors.name = 'Nama maksimal 60 karakter.'
  if (!input.brand.trim()) errors.brand = 'Brand wajib diisi.'
  if (input.variants.length === 0) {
    errors.variants = 'Aktifkan minimal satu ukuran.'
  } else if (input.variants.some((v) => !Number.isFinite(v.price) || v.price <= 0)) {
    errors.variants = 'Harga setiap ukuran harus lebih dari 0.'
  }
  const image = input.image.trim()
  if (image && !IMAGE_PATTERN.test(image)) {
    errors.image = 'Pilih gambar lokal atau isi URL yang diawali https://.'
  }
  return errors
}

export type NoteField = 'name' | 'pricePerMl' | 'colorHex' | 'intensity'

export function validateNoteInput(input: {
  name: string
  pricePerMl: number
  colorHex: string
  intensity: number
}): FieldErrors<NoteField> {
  const errors: FieldErrors<NoteField> = {}
  if (!input.name.trim()) errors.name = 'Nama bibit wajib diisi.'
  if (!Number.isFinite(input.pricePerMl) || input.pricePerMl < MIN_NOTE_PRICE_PER_ML) {
    errors.pricePerMl = 'Harga per ml minimal Rp 1.000.'
  }
  if (!/^#[0-9a-f]{6}$/i.test(input.colorHex.trim())) {
    errors.colorHex = 'Gunakan kode warna 6 digit, contoh #C9B1BD.'
  }
  if (![1, 2, 3, 4, 5].includes(input.intensity)) errors.intensity = 'Intensitas 1 sampai 5.'
  return errors
}

export type ShippingField = 'courier' | 'eta' | 'cost'

export function validateShippingInput(input: {
  courier: string
  eta: string
  cost: number
}): FieldErrors<ShippingField> {
  const errors: FieldErrors<ShippingField> = {}
  if (!input.courier.trim()) errors.courier = 'Nama kurir wajib diisi.'
  if (!input.eta.trim()) errors.eta = 'Estimasi wajib diisi.'
  if (!Number.isFinite(input.cost) || input.cost < 0) errors.cost = 'Ongkir tidak boleh negatif.'
  return errors
}
