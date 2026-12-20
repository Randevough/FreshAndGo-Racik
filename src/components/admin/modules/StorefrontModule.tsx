import { useState, type FormEvent, type ReactNode } from 'react'
import { getBannerPromo, getFreeShippingPromo, getPromoBannerText } from '../../../lib/promos'
import { formatRupiah } from '../../../lib/scentPricing'
import { DEFAULT_STOREFRONT } from '../../../lib/storefront'
import { useStoreData } from '../../../store/storeData'
import { Button } from '../../ui'
import { useAdminToast } from '../AdminToast'
import { AdminSwitch, FormField } from '../AdminUi'
import type { AdminTabId } from '../navConfig'

function SettingCard({
  id,
  title,
  description,
  dirty,
  onSubmit,
  onReset,
  children,
}: {
  id: string
  title: string
  description: string
  dirty: boolean
  onSubmit: (e: FormEvent) => void
  onReset: () => void
  children: ReactNode
}) {
  return (
    <form className="admin-card admin-setting-card" onSubmit={onSubmit} aria-labelledby={`${id}-title`} noValidate>
      <div className="admin-setting-head">
        <h3 id={`${id}-title`}>{title}</h3>
        <p>{description}</p>
      </div>
      <div className="admin-form-section">{children}</div>
      <div className="admin-setting-foot">
        <Button type="button" variant="secondary" onClick={onReset}>
          Kembalikan teks bawaan
        </Button>
        <Button type="submit" disabled={!dirty}>
          Simpan
        </Button>
      </div>
    </form>
  )
}

function AnnouncementCard() {
  const { storefront, updateStorefront, promoCodes } = useStoreData()
  const { notify } = useAdminToast()
  const saved = storefront.announcement
  const [enabled, setEnabled] = useState(saved.enabled)
  const [text, setText] = useState(saved.text)
  const bannerPromo = getBannerPromo(promoCodes)
  const dirty = enabled !== saved.enabled || text !== saved.text

  return (
    <SettingCard
      id="setting-announcement"
      title="Banner atas"
      description="Strip pengumuman di atas semua halaman toko."
      dirty={dirty}
      onReset={() => {
        setEnabled(DEFAULT_STOREFRONT.announcement.enabled)
        setText(DEFAULT_STOREFRONT.announcement.text)
      }}
      onSubmit={(e) => {
        e.preventDefault()
        updateStorefront({ ...storefront, announcement: { enabled, text: text.trim() } })
        notify('Banner atas disimpan.')
      }}
    >
      <AdminSwitch
        checked={enabled}
        label="Tampilkan banner atas"
        onText="Banner tampil"
        offText="Banner disembunyikan"
        onChange={setEnabled}
      />
      <FormField
        id="announcement-text"
        label="Teks banner"
        hint={
          bannerPromo
            ? `Kosongkan untuk teks otomatis: ${getPromoBannerText(bannerPromo)} ${bannerPromo.code}`
            : 'Tidak ada promo banner aktif. Isi teks agar banner tetap tampil.'
        }
      >
        {(aria) => (
          <input
            {...aria}
            className="input"
            value={text}
            maxLength={140}
            placeholder="Contoh: Gratis konsultasi aroma setiap Sabtu"
            onChange={(e) => setText(e.target.value)}
          />
        )}
      </FormField>
    </SettingCard>
  )
}

function AtelierCard() {
  const { storefront, updateStorefront } = useStoreData()
  const { notify } = useAdminToast()
  const saved = storefront.atelier
  const [enabled, setEnabled] = useState(saved.enabled)
  const [eyebrow, setEyebrow] = useState(saved.eyebrow)
  const [title, setTitle] = useState(saved.title)
  const [description, setDescription] = useState(saved.description)
  const [error, setError] = useState<string | undefined>()
  const dirty =
    enabled !== saved.enabled ||
    eyebrow !== saved.eyebrow ||
    title !== saved.title ||
    description !== saved.description

  return (
    <SettingCard
      id="setting-atelier"
      title="Penawaran Atelier"
      description="Judul dan penjelasan section promo di Beranda. Kartu promo diatur di Kode Promo."
      dirty={dirty}
      onReset={() => {
        setEnabled(DEFAULT_STOREFRONT.atelier.enabled)
        setEyebrow(DEFAULT_STOREFRONT.atelier.eyebrow)
        setTitle(DEFAULT_STOREFRONT.atelier.title)
        setDescription(DEFAULT_STOREFRONT.atelier.description)
        setError(undefined)
      }}
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) {
          setError('Judul wajib diisi.')
          document.getElementById('atelier-title')?.focus()
          return
        }
        setError(undefined)
        updateStorefront({
          ...storefront,
          atelier: { enabled, eyebrow: eyebrow.trim(), title: title.trim(), description: description.trim() },
        })
        notify('Teks Penawaran Atelier disimpan.')
      }}
    >
      <AdminSwitch
        checked={enabled}
        label="Tampilkan Penawaran Atelier"
        onText="Section tampil di Beranda"
        offText="Section disembunyikan"
        onChange={setEnabled}
      />
      <FormField id="atelier-eyebrow" label="Label kecil">
        {(aria) => <input {...aria} className="input" value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} />}
      </FormField>
      <FormField id="atelier-title" label="Judul" error={error}>
        {(aria) => <input {...aria} className="input" value={title} onChange={(e) => setTitle(e.target.value)} />}
      </FormField>
      <FormField id="atelier-desc" label="Penjelasan">
        {(aria) => (
          <textarea
            {...aria}
            className="input admin-textarea"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        )}
      </FormField>
    </SettingCard>
  )
}

function FreeShippingCard({ goTo }: { goTo: (tab: AdminTabId) => void }) {
  const { storefront, updateStorefront, promoCodes, updatePromoCode } = useStoreData()
  const { notify } = useAdminToast()
  const saved = storefront.freeShipping
  const promo = getFreeShippingPromo(promoCodes)
  const [enabled, setEnabled] = useState(saved.enabled)
  const [threshold, setThreshold] = useState(String(promo?.minSubtotal ?? ''))
  const [progressCopy, setProgressCopy] = useState(saved.progressCopy)
  const [metCopy, setMetCopy] = useState(saved.metCopy)
  const [errors, setErrors] = useState<{ threshold?: string; progress?: string; met?: string }>({})

  const thresholdChanged = !!promo && threshold.trim() !== String(promo.minSubtotal)
  const dirty =
    enabled !== saved.enabled ||
    progressCopy !== saved.progressCopy ||
    metCopy !== saved.metCopy ||
    thresholdChanged

  return (
    <SettingCard
      id="setting-shipping"
      title="Gratis Ongkir"
      description="Bar progres di Cart dan Mini Cart. Ambang belanja mengikuti promo gratis ongkir aktif."
      dirty={dirty}
      onReset={() => {
        setEnabled(DEFAULT_STOREFRONT.freeShipping.enabled)
        setProgressCopy(DEFAULT_STOREFRONT.freeShipping.progressCopy)
        setMetCopy(DEFAULT_STOREFRONT.freeShipping.metCopy)
        setErrors({})
      }}
      onSubmit={(e) => {
        e.preventDefault()
        const next: typeof errors = {}
        const value = Number(threshold)
        if (promo && (!threshold.trim() || !Number.isFinite(value) || value <= 0)) {
          next.threshold = 'Ambang harus lebih dari 0.'
        }
        if (!progressCopy.trim()) next.progress = 'Teks progres wajib diisi.'
        if (!metCopy.trim()) next.met = 'Teks tercapai wajib diisi.'
        setErrors(next)
        if (next.threshold) return void document.getElementById('shipping-threshold')?.focus()
        if (next.progress) return void document.getElementById('shipping-progress-copy')?.focus()
        if (next.met) return void document.getElementById('shipping-met-copy')?.focus()

        updateStorefront({
          ...storefront,
          freeShipping: { enabled, progressCopy: progressCopy.trim(), metCopy: metCopy.trim() },
        })
        if (promo && thresholdChanged) updatePromoCode(promo.code, { minSubtotal: Math.round(value) })
        notify('Pengaturan Gratis Ongkir disimpan.')
      }}
    >
      <AdminSwitch
        checked={enabled}
        label="Tampilkan bar Gratis Ongkir"
        onText="Bar tampil di Cart"
        offText="Bar disembunyikan"
        onChange={setEnabled}
      />
      {promo ? (
        <FormField
          id="shipping-threshold"
          label={`Ambang belanja (Rp), promo ${promo.code}`}
          hint="Mengubah ambang ini juga mengubah syarat minimal promo di Checkout."
          error={errors.threshold}
        >
          {(aria) => (
            <input
              {...aria}
              className="input tabular-nums"
              type="number"
              inputMode="numeric"
              min={1}
              step={10000}
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
          )}
        </FormField>
      ) : (
        <div className="admin-notice" role="note">
          <strong>Belum ada promo gratis ongkir aktif</strong>
          <span>Bar tidak tampil di toko sampai promo diaktifkan.</span>
          <button type="button" className="text-link" onClick={() => goTo('promo-codes')}>
            Buka Kode Promo
          </button>
        </div>
      )}
      <FormField
        id="shipping-progress-copy"
        label="Teks progres"
        hint={`Gunakan {jumlah} untuk sisa belanja. Contoh hasil: Tambah ${formatRupiah(120000)} lagi untuk Gratis Ongkir`}
        error={errors.progress}
      >
        {(aria) => (
          <input {...aria} className="input" value={progressCopy} onChange={(e) => setProgressCopy(e.target.value)} />
        )}
      </FormField>
      <FormField
        id="shipping-met-copy"
        label="Teks saat tercapai"
        hint="Gunakan {kode} untuk kode promo."
        error={errors.met}
      >
        {(aria) => <input {...aria} className="input" value={metCopy} onChange={(e) => setMetCopy(e.target.value)} />}
      </FormField>
    </SettingCard>
  )
}

export default function StorefrontModule({ goTo }: { goTo: (tab: AdminTabId) => void }) {
  return (
    <div className="admin-stack">
      <AnnouncementCard />
      <AtelierCard />
      <FreeShippingCard goTo={goTo} />
    </div>
  )
}
