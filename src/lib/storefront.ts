import type { StorefrontSettings } from '../types'

export const DEFAULT_STOREFRONT: StorefrontSettings = {
  announcement: { enabled: true, text: '' },
  atelier: {
    enabled: true,
    eyebrow: 'ATELIER PRIVILEGES',
    title: 'Penawaran Atelier',
    description:
      'Aktifkan hak istimewa langsung ke Cart dalam 1 klik. Potongan otomatis diterapkan saat kamu menuju Checkout.',
  },
  freeShipping: {
    enabled: true,
    progressCopy: 'Tambah {jumlah} lagi untuk Gratis Ongkir',
    metCopy: 'Gratis Ongkir aktif ({kode})',
  },
}

/** Splits a copy template on a token so the caller can wrap the value in markup. */
export function splitCopy(template: string, token: string): string[] {
  return template.split(token)
}

export function fillCopy(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (text, [token, value]) => text.split(`{${token}}`).join(value),
    template,
  )
}
