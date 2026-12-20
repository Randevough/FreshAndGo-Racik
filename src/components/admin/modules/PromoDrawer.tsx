import { useState, type FormEvent } from 'react'
import { ArchiveIcon } from '@phosphor-icons/react/dist/csr/Archive'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { TrashIcon } from '@phosphor-icons/react/dist/csr/Trash'
import {
  getPromoPreview,
  validatePromoInput,
  type PromoField,
} from '../../../lib/promos'
import { useStoreData } from '../../../store/storeData'
import type { PromoCode } from '../../../types'
import { Button } from '../../ui'
import AdminDrawer from '../AdminDrawer'
import { useAdminToast } from '../AdminToast'
import { AdminSwitch, InlineConfirm } from '../AdminUi'

interface Draft {
  code: string
  type: PromoCode['type']
  appliesTo: PromoCode['appliesTo']
  value: string
  maxDiscount: string
  minSubtotal: string
  minBottles: string
  description: string
  title: string
  benefit: string
  active: boolean
  featured: boolean
  showInBanner: boolean
}

const EMPTY_DRAFT: Draft = {
  code: '',
  type: 'percent',
  appliesTo: 'all',
  value: '10',
  maxDiscount: '75000',
  minSubtotal: '150000',
  minBottles: '',
  description: '',
  title: '',
  benefit: '',
  active: true,
  featured: false,
  showInBanner: false,
}

function toDraft(promo: PromoCode | null): Draft {
  if (!promo) return EMPTY_DRAFT
  return {
    code: promo.code,
    type: promo.type,
    appliesTo: promo.appliesTo,
    value: String(promo.value),
    maxDiscount: String(promo.maxDiscount),
    minSubtotal: String(promo.minSubtotal),
    minBottles: promo.minBottles ? String(promo.minBottles) : '',
    description: promo.description,
    title: promo.title ?? '',
    benefit: promo.benefit ?? '',
    active: promo.active,
    featured: !!promo.featured,
    showInBanner: !!promo.showInBanner,
  }
}

const toNumber = (raw: string): number => (raw.trim() === '' ? NaN : Number(raw))

function parseDraft(draft: Draft) {
  const bottlesRaw = draft.minBottles.trim()
  return {
    code: draft.code.trim().toUpperCase(),
    type: draft.type,
    appliesTo: draft.appliesTo,
    value: toNumber(draft.value),
    maxDiscount: toNumber(draft.maxDiscount),
    minSubtotal: toNumber(draft.minSubtotal),
    minBottles: bottlesRaw === '' ? undefined : Number(bottlesRaw),
  }
}

const FIELD_IDS: Record<PromoField, string> = {
  code: 'promo-code',
  value: 'promo-value',
  minSubtotal: 'promo-min',
  maxDiscount: 'promo-max',
  minBottles: 'promo-bottles',
}

export default function PromoDrawer({
  promo,
  onClose,
}: {
  /** null = create a new promo */
  promo: PromoCode | null
  onClose: () => void
}) {
  const { promoCodes, addPromoCode, updatePromoCode, archivePromoCode, restorePromoCode, deletePromoCode } =
    useStoreData()
  const { notify } = useAdminToast()
  const isEdit = promo !== null
  const [draft, setDraft] = useState<Draft>(() => toDraft(promo))
  const [errors, setErrors] = useState<Partial<Record<PromoField, string>>>({})

  const patch = (next: Partial<Draft>) => setDraft((d) => ({ ...d, ...next }))

  const setType = (type: PromoCode['type']) =>
    setDraft((d) => ({
      ...d,
      type,
      appliesTo:
        type === 'shipping' ? 'shipping' : d.appliesTo === 'shipping' ? 'all' : d.appliesTo,
    }))

  const parsed = parseDraft(draft)

  const previewPromo: PromoCode = {
    code: parsed.code || 'KODE',
    description: draft.description,
    type: parsed.type,
    value: parsed.value,
    minSubtotal: Number.isFinite(parsed.minSubtotal) ? parsed.minSubtotal : 0,
    maxDiscount: parsed.maxDiscount,
    appliesTo: parsed.appliesTo,
    active: draft.active,
    minBottles: parsed.minBottles && parsed.minBottles > 0 ? parsed.minBottles : undefined,
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found = validatePromoInput(
      parsed,
      promoCodes.map((p) => p.code),
      isEdit ? 'edit' : 'create',
    )
    setErrors(found)
    const firstInvalid = (Object.keys(found) as PromoField[])[0]
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }

    const code = isEdit ? promo.code : parsed.code
    const fields = {
      description: draft.description.trim() || `Promo ${code}`,
      type: parsed.type,
      value: parsed.value,
      minSubtotal: parsed.minSubtotal,
      maxDiscount: parsed.maxDiscount,
      appliesTo: parsed.appliesTo,
      active: draft.active,
      minBottles: parsed.minBottles ?? 0,
      title: draft.title.trim(),
      benefit: draft.benefit.trim(),
      featured: draft.featured,
      showInBanner: draft.showInBanner,
    }

    if (isEdit) {
      updatePromoCode(code, fields)
      notify(`Promo ${code} disimpan.`)
    } else {
      const res = addPromoCode({ code, archived: false, ...fields })
      if (!res.ok) {
        setErrors({ code: res.error ?? 'Kode promo sudah dipakai.' })
        return
      }
      notify(`Promo ${code} ditambahkan.`)
    }
    onClose()
  }

  const archived = !!promo?.archived
  const shipping = draft.type === 'shipping'

  return (
    <AdminDrawer
      title={isEdit ? `Ubah promo ${promo.code}` : 'Tambah promo'}
      description={
        isEdit
          ? 'Perubahan langsung tampil di Beranda, banner, Cart, dan Checkout.'
          : 'Promo aktif langsung bisa dipakai di Cart dan Checkout.'
      }
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="promo-form">
            {isEdit ? 'Simpan perubahan' : 'Tambah promo'}
          </Button>
        </>
      }
    >
      <form id="promo-form" className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-preview" aria-label="Pratinjau promo">
          <span className="editorial-eyebrow">Pratinjau</span>
          <p>{getPromoPreview(previewPromo)}</p>
        </div>

        <div className="admin-form-section">
          <div className="field">
            <label htmlFor={FIELD_IDS.code}>Kode promo</label>
            <input
              id={FIELD_IDS.code}
              className="input"
              placeholder="Contoh: ATELIER20"
              value={draft.code}
              disabled={isEdit}
              maxLength={20}
              autoComplete="off"
              aria-invalid={!!errors.code}
              aria-describedby={errors.code ? 'promo-code-error' : isEdit ? 'promo-code-hint' : undefined}
              onChange={(e) => patch({ code: e.target.value.toUpperCase() })}
            />
            {isEdit && (
              <p id="promo-code-hint" className="admin-hint">
                Kode tidak bisa diubah. Buat promo baru jika butuh kode lain.
              </p>
            )}
            {errors.code && (
              <p id="promo-code-error" className="admin-error">
                {errors.code}
              </p>
            )}
          </div>

          <div className="admin-two">
            <div className="field">
              <label htmlFor="promo-type">Tipe</label>
              <select
                id="promo-type"
                className="input"
                value={draft.type}
                onChange={(e) => setType(e.target.value as PromoCode['type'])}
              >
                <option value="percent">Persen (%)</option>
                <option value="fixed">Nominal (Rp)</option>
                <option value="shipping">Gratis ongkir (Rp)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor={FIELD_IDS.value}>
                {draft.type === 'percent' ? 'Persentase (%)' : 'Nilai (Rp)'}
              </label>
              <input
                id={FIELD_IDS.value}
                className="input tabular-nums"
                type="number"
                inputMode="numeric"
                min={1}
                value={draft.value}
                aria-invalid={!!errors.value}
                aria-describedby={errors.value ? 'promo-value-error' : undefined}
                onChange={(e) => patch({ value: e.target.value })}
              />
              {errors.value && (
                <p id="promo-value-error" className="admin-error">
                  {errors.value}
                </p>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="promo-scope">Berlaku untuk</label>
            <select
              id="promo-scope"
              className="input"
              value={draft.appliesTo}
              disabled={shipping}
              onChange={(e) => patch({ appliesTo: e.target.value as PromoCode['appliesTo'] })}
            >
              {shipping ? (
                <option value="shipping">Biaya pengiriman</option>
              ) : (
                <>
                  <option value="all">Semua item</option>
                  <option value="custom">Hanya Custom Scent Lab</option>
                </>
              )}
            </select>
          </div>

          <div className="admin-two">
            <div className="field">
              <label htmlFor={FIELD_IDS.maxDiscount}>
                {shipping ? 'Plafon subsidi (Rp)' : 'Plafon diskon (Rp)'}
              </label>
              <input
                id={FIELD_IDS.maxDiscount}
                className="input tabular-nums"
                type="number"
                inputMode="numeric"
                min={1}
                step={1000}
                value={draft.maxDiscount}
                aria-invalid={!!errors.maxDiscount}
                aria-describedby={errors.maxDiscount ? 'promo-max-error' : undefined}
                onChange={(e) => patch({ maxDiscount: e.target.value })}
              />
              {errors.maxDiscount && (
                <p id="promo-max-error" className="admin-error">
                  {errors.maxDiscount}
                </p>
              )}
            </div>
            <div className="field">
              <label htmlFor={FIELD_IDS.minSubtotal}>Minimal belanja (Rp)</label>
              <input
                id={FIELD_IDS.minSubtotal}
                className="input tabular-nums"
                type="number"
                inputMode="numeric"
                min={0}
                step={10000}
                value={draft.minSubtotal}
                aria-invalid={!!errors.minSubtotal}
                aria-describedby={errors.minSubtotal ? 'promo-min-error' : undefined}
                onChange={(e) => patch({ minSubtotal: e.target.value })}
              />
              {errors.minSubtotal && (
                <p id="promo-min-error" className="admin-error">
                  {errors.minSubtotal}
                </p>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor={FIELD_IDS.minBottles}>Atau minimal botol (opsional)</label>
            <input
              id={FIELD_IDS.minBottles}
              className="input tabular-nums"
              type="number"
              inputMode="numeric"
              min={1}
              max={99}
              placeholder="Kosongkan jika tidak dipakai"
              value={draft.minBottles}
              aria-invalid={!!errors.minBottles}
              aria-describedby={errors.minBottles ? 'promo-bottles-error' : undefined}
              onChange={(e) => patch({ minBottles: e.target.value })}
            />
            {errors.minBottles && (
              <p id="promo-bottles-error" className="admin-error">
                {errors.minBottles}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="promo-desc">Deskripsi (tampil di Checkout)</label>
            <textarea
              id="promo-desc"
              className="input admin-textarea"
              rows={2}
              value={draft.description}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </div>
        </div>

        <fieldset className="admin-form-section admin-fieldset">
          <legend>Tampilan di toko</legend>
          <div className="field">
            <label htmlFor="promo-title">Judul penawaran (opsional)</label>
            <input
              id="promo-title"
              className="input"
              placeholder="Contoh: Diskon Racikan Pertama"
              value={draft.title}
              onChange={(e) => patch({ title: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="promo-benefit">Kalimat manfaat (opsional)</label>
            <input
              id="promo-benefit"
              className="input"
              placeholder="Contoh: Hemat hingga Rp 50.000 untuk transaksi pertama."
              value={draft.benefit}
              onChange={(e) => patch({ benefit: e.target.value })}
            />
          </div>
          <div className="admin-switch-list">
            <AdminSwitch
              checked={draft.active}
              onChange={(next) => patch({ active: next })}
              label="Promo aktif"
              onText="Aktif, bisa dipakai pelanggan"
              offText="Nonaktif, tidak bisa dipakai"
              disabled={archived}
            />
            <AdminSwitch
              checked={draft.featured}
              onChange={(next) => patch({ featured: next })}
              label="Tampilkan di Penawaran Atelier"
              onText="Tampil di Penawaran Atelier (Beranda)"
              offText="Tidak tampil di Penawaran Atelier"
            />
            <AdminSwitch
              checked={draft.showInBanner}
              onChange={(next) => patch({ showInBanner: next })}
              label="Jadikan banner atas"
              onText="Jadi banner atas (menggantikan banner lain)"
              offText="Bukan banner atas"
            />
          </div>
        </fieldset>

        {isEdit && (
          <section className="admin-form-section admin-danger-zone" aria-label="Arsip dan hapus">
            <h3>Arsip dan hapus</h3>
            <p className="admin-hint">
              Arsip menyembunyikan promo dari toko tanpa menghapus datanya. Hapus permanen tidak bisa
              dibatalkan.
            </p>
            <div className="admin-danger-actions">
              {archived ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    restorePromoCode(promo.code)
                    notify(`Promo ${promo.code} dipulihkan sebagai nonaktif.`)
                    onClose()
                  }}
                >
                  <ArrowCounterClockwiseIcon size={16} aria-hidden="true" /> Pulihkan dari arsip
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    archivePromoCode(promo.code)
                    notify(`Promo ${promo.code} diarsipkan dan hilang dari toko.`)
                    onClose()
                  }}
                >
                  <ArchiveIcon size={16} aria-hidden="true" /> Arsipkan
                </Button>
              )}
              <InlineConfirm
                triggerLabel="Hapus permanen"
                triggerIcon={<TrashIcon size={16} aria-hidden="true" />}
                message={`Hapus ${promo.code} secara permanen? Data promo ini hilang dan tidak bisa dipulihkan.`}
                confirmLabel="Ya, hapus permanen"
                onConfirm={() => {
                  deletePromoCode(promo.code)
                  notify(`Promo ${promo.code} dihapus permanen.`)
                  onClose()
                }}
              />
            </div>
          </section>
        )}
      </form>
    </AdminDrawer>
  )
}
