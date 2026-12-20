import { useState, type FormEvent } from 'react'
import { LOCAL_IMAGES } from '../../../data/imageLibrary'
import {
  CONCENTRATION_LIST,
  GENDER_LIST,
  OCCASION_LIST,
  SCENT_FAMILIES,
} from '../../../data/products'
import { validateProductInput, type ProductField } from '../../../lib/adminInput'
import { assetUrl } from '../../../lib/assets'
import { useStoreData } from '../../../store/storeData'
import type { BottleSizeMl, Product } from '../../../types'
import { Button } from '../../ui'
import AdminDrawer from '../AdminDrawer'
import { useAdminToast } from '../AdminToast'
import { AdminSwitch, ArchiveDeleteZone, FormField } from '../AdminUi'

const SIZES: BottleSizeMl[] = [30, 50, 100]
const DEFAULT_PRICES: Record<BottleSizeMl, string> = { 30: '119000', 50: '169000', 100: '259000' }
const BADGES: Array<{ key: Product['badges'][number]; label: string }> = [
  { key: 'viral', label: 'Viral' },
  { key: 'new', label: 'New Arrival' },
  { key: 'best', label: 'Best Seller' },
  { key: 'selection', label: 'Selection' },
  { key: 'promo', label: 'Promo' },
]
const URL_CHOICE = '__url'

interface VariantDraft {
  enabled: boolean
  price: string
  available: boolean
}

interface Draft {
  name: string
  brand: string
  gender: Product['gender']
  family: Product['family']
  concentration: Product['concentration']
  desc: string
  top: string
  middle: string
  base: string
  occasions: Product['occasions']
  badges: Product['badges']
  variants: Record<BottleSizeMl, VariantDraft>
  imageChoice: string
  imageUrl: string
  published: boolean
}

function toDraft(product: Product | null): Draft {
  const variants = {} as Record<BottleSizeMl, VariantDraft>
  for (const size of SIZES) {
    const found = product?.variants.find((v) => v.sizeMl === size)
    variants[size] = {
      enabled: product ? !!found : true,
      price: found ? String(found.price) : DEFAULT_PRICES[size],
      available: found?.available ?? true,
    }
  }
  const image = product?.image ?? ''
  const isLocal = LOCAL_IMAGES.some((i) => i.path === image)
  return {
    name: product?.name ?? '',
    brand: product?.brand ?? 'Fresh & Go Signature',
    gender: product?.gender ?? 'Unisex',
    family: product?.family ?? 'Fresh',
    concentration: product?.concentration ?? 'EDP',
    desc: product?.desc ?? '',
    top: product?.notes.top ?? '',
    middle: product?.notes.middle ?? '',
    base: product?.notes.base ?? '',
    occasions: product?.occasions ?? [],
    badges: product?.badges ?? [],
    variants,
    imageChoice: !image ? '' : isLocal ? image : URL_CHOICE,
    imageUrl: image && !isLocal ? image : '',
    published: product?.published ?? true,
  }
}

function resolveImage(draft: Draft): string {
  if (draft.imageChoice === URL_CHOICE) return draft.imageUrl.trim()
  return draft.imageChoice
}

function toggleIn<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

const FIELD_IDS: Record<ProductField, string> = {
  name: 'product-name',
  brand: 'product-brand',
  variants: 'product-variant-30',
  image: 'product-image-url',
}

export default function ProductDrawer({
  product,
  onClose,
}: {
  /** null = create a new product */
  product: Product | null
  onClose: () => void
}) {
  const { addProduct, updateProduct, archiveProduct, restoreProduct, deleteProduct } = useStoreData()
  const { notify } = useAdminToast()
  const isEdit = product !== null
  const [draft, setDraft] = useState<Draft>(() => toDraft(product))
  const [errors, setErrors] = useState<Partial<Record<ProductField, string>>>({})
  const [imageBroken, setImageBroken] = useState(false)

  const patch = (next: Partial<Draft>) => setDraft((d) => ({ ...d, ...next }))
  const patchVariant = (size: BottleSizeMl, next: Partial<VariantDraft>) =>
    setDraft((d) => ({ ...d, variants: { ...d.variants, [size]: { ...d.variants[size], ...next } } }))

  const image = resolveImage(draft)
  const archived = !!product?.archived

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const enabled = SIZES.filter((s) => draft.variants[s].enabled)
    const found = validateProductInput({
      name: draft.name,
      brand: draft.brand,
      variants: enabled.map((s) => ({ sizeMl: s, price: Number(draft.variants[s].price) })),
      image,
    })
    setErrors(found)
    const first = (Object.keys(found) as ProductField[])[0]
    if (first) {
      document.getElementById(FIELD_IDS[first])?.focus()
      return
    }

    const variants: Product['variants'] = enabled.map((size) => {
      const existing = product?.variants.find((v) => v.sizeMl === size)
      return {
        ...(existing ?? { id: `${size}ml`, sizeMl: size }),
        sizeMl: size,
        price: Math.round(Number(draft.variants[size].price)),
        available: draft.variants[size].available,
      }
    })

    const fields = {
      name: draft.name.trim(),
      brand: draft.brand.trim(),
      gender: draft.gender,
      family: draft.family,
      concentration: draft.concentration,
      desc: draft.desc.trim(),
      notes: { top: draft.top.trim(), middle: draft.middle.trim(), base: draft.base.trim() },
      occasions: draft.occasions,
      badges: draft.badges,
      variants,
      image,
      published: archived ? false : draft.published,
    }

    if (isEdit) {
      updateProduct(product.id, fields)
      notify(`Parfum ${fields.name} disimpan.`)
    } else {
      addProduct({
        ...fields,
        accords: [],
        colors: ['#B8B5AA', '#EFECE6'],
        archived: false,
      })
      notify(`Parfum ${fields.name} ditambahkan.`)
    }
    onClose()
  }

  return (
    <AdminDrawer
      title={isEdit ? `Ubah ${product.name}` : 'Tambah parfum'}
      description="Perubahan langsung tampil di Beranda, Katalog, Detail Produk, dan Cart."
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="product-form">
            {isEdit ? 'Simpan perubahan' : 'Tambah parfum'}
          </Button>
        </>
      }
    >
      <form id="product-form" className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-form-section">
          <FormField id="product-name" label="Nama parfum" error={errors.name}>
            {(aria) => (
              <input
                {...aria}
                className="input"
                value={draft.name}
                maxLength={60}
                onChange={(e) => patch({ name: e.target.value })}
              />
            )}
          </FormField>
          <FormField id="product-brand" label="Brand" error={errors.brand}>
            {(aria) => (
              <input {...aria} className="input" value={draft.brand} onChange={(e) => patch({ brand: e.target.value })} />
            )}
          </FormField>
          <div className="admin-two">
            <FormField id="product-gender" label="Gender">
              {(aria) => (
                <select
                  {...aria}
                  className="input"
                  value={draft.gender}
                  onChange={(e) => patch({ gender: e.target.value as Product['gender'] })}
                >
                  {GENDER_LIST.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField id="product-conc" label="Konsentrasi">
              {(aria) => (
                <select
                  {...aria}
                  className="input"
                  value={draft.concentration}
                  onChange={(e) => patch({ concentration: e.target.value as Product['concentration'] })}
                >
                  {CONCENTRATION_LIST.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              )}
            </FormField>
          </div>
          <FormField id="product-family" label="Scent family">
            {(aria) => (
              <select
                {...aria}
                className="input"
                value={draft.family}
                onChange={(e) => patch({ family: e.target.value as Product['family'] })}
              >
                {SCENT_FAMILIES.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            )}
          </FormField>
          <FormField id="product-desc" label="Deskripsi">
            {(aria) => (
              <textarea
                {...aria}
                className="input admin-textarea"
                rows={3}
                value={draft.desc}
                onChange={(e) => patch({ desc: e.target.value })}
              />
            )}
          </FormField>
        </div>

        <fieldset className="admin-form-section admin-fieldset">
          <legend>Notes aroma</legend>
          <FormField id="product-top" label="Top notes">
            {(aria) => <input {...aria} className="input" value={draft.top} onChange={(e) => patch({ top: e.target.value })} />}
          </FormField>
          <FormField id="product-middle" label="Heart notes">
            {(aria) => (
              <input {...aria} className="input" value={draft.middle} onChange={(e) => patch({ middle: e.target.value })} />
            )}
          </FormField>
          <FormField id="product-base" label="Base notes">
            {(aria) => <input {...aria} className="input" value={draft.base} onChange={(e) => patch({ base: e.target.value })} />}
          </FormField>
        </fieldset>

        <fieldset
          className="admin-form-section admin-fieldset"
          aria-describedby={errors.variants ? 'product-variants-error' : undefined}
        >
          <legend>Ukuran, harga, dan stok</legend>
          {SIZES.map((size) => {
            const v = draft.variants[size]
            return (
              <div className="admin-variant-row" key={size}>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={v.enabled}
                    onChange={(e) => patchVariant(size, { enabled: e.target.checked })}
                  />
                  <span>{size} ml</span>
                </label>
                <label className="admin-price-field">
                  <span className="admin-price-unit" aria-hidden="true">
                    Rp
                  </span>
                  <input
                    id={`product-variant-${size}`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1000}
                    disabled={!v.enabled}
                    aria-label={`Harga ${size} ml`}
                    className="admin-price-input admin-price-wide tabular-nums"
                    value={v.price}
                    onChange={(e) => patchVariant(size, { price: e.target.value })}
                  />
                </label>
                <AdminSwitch
                  checked={v.available}
                  disabled={!v.enabled}
                  label={`Stok ${size} ml`}
                  onText="Ada"
                  offText="Habis"
                  onChange={(next) => patchVariant(size, { available: next })}
                />
              </div>
            )
          })}
          {errors.variants && (
            <p id="product-variants-error" className="admin-error">
              {errors.variants}
            </p>
          )}
        </fieldset>

        <fieldset className="admin-form-section admin-fieldset">
          <legend>Badge dan acara</legend>
          <div className="admin-chip-group" role="group" aria-label="Badge">
            {BADGES.map((b) => (
              <button
                key={b.key}
                type="button"
                className="admin-pill"
                aria-pressed={draft.badges.includes(b.key)}
                onClick={() => patch({ badges: toggleIn(draft.badges, b.key) })}
              >
                {b.label}
              </button>
            ))}
          </div>
          <div className="admin-chip-group" role="group" aria-label="Acara">
            {OCCASION_LIST.map((o) => (
              <button
                key={o}
                type="button"
                className="admin-pill"
                aria-pressed={draft.occasions.includes(o)}
                onClick={() => patch({ occasions: toggleIn(draft.occasions, o) })}
              >
                {o}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="admin-form-section admin-fieldset">
          <legend>Gambar</legend>
          <FormField
            id="product-image"
            label="Sumber gambar"
            hint="Tanpa unggah file. Pilih aset lokal atau tempel URL."
          >
            {(aria) => (
              <select
                {...aria}
                className="input"
                value={draft.imageChoice}
                onChange={(e) => {
                  setImageBroken(false)
                  patch({ imageChoice: e.target.value })
                }}
              >
                <option value="">Ilustrasi bawaan</option>
                {LOCAL_IMAGES.map((img) => (
                  <option key={img.path} value={img.path}>
                    {img.label}
                  </option>
                ))}
                <option value={URL_CHOICE}>URL gambar sendiri</option>
              </select>
            )}
          </FormField>
          {draft.imageChoice === URL_CHOICE && (
            <FormField id="product-image-url" label="URL gambar" error={errors.image}>
              {(aria) => (
                <input
                  {...aria}
                  className="input"
                  type="url"
                  placeholder="https://"
                  value={draft.imageUrl}
                  onChange={(e) => {
                    setImageBroken(false)
                    patch({ imageUrl: e.target.value })
                  }}
                />
              )}
            </FormField>
          )}
          {image && (
            <div className="admin-image-preview">
              {imageBroken ? (
                <p className="admin-hint">Gambar tidak bisa dimuat. Periksa URL atau pilih aset lokal.</p>
              ) : (
                <img
                  src={assetUrl(image)}
                  alt={`Pratinjau gambar ${draft.name || 'parfum'}`}
                  onError={() => setImageBroken(true)}
                />
              )}
            </div>
          )}
        </fieldset>

        <div className="admin-form-section">
          <AdminSwitch
            checked={archived ? false : draft.published}
            disabled={archived}
            label="Tayang di toko"
            onText="Tayang di Katalog dan Beranda"
            offText="Draf, tidak tampil di toko"
            onChange={(next) => patch({ published: next })}
          />
        </div>

        {isEdit && (
          <ArchiveDeleteZone
            archived={archived}
            description="Arsip menyembunyikan parfum dari toko tanpa menghapus datanya. Hapus permanen tidak bisa dibatalkan, tetapi riwayat pesanan tetap utuh."
            deleteMessage={`Hapus ${product.name} secara permanen? Parfum hilang dari Katalog dan item di Cart akan dilepas.`}
            onArchive={() => {
              archiveProduct(product.id)
              notify(`Parfum ${product.name} diarsipkan dan hilang dari toko.`)
              onClose()
            }}
            onRestore={() => {
              restoreProduct(product.id)
              notify(`Parfum ${product.name} dipulihkan sebagai draf.`)
              onClose()
            }}
            onDelete={() => {
              deleteProduct(product.id)
              notify(`Parfum ${product.name} dihapus permanen.`)
              onClose()
            }}
          />
        )}
      </form>
    </AdminDrawer>
  )
}
