import { useMemo, useRef, useState } from 'react'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { DownloadSimpleIcon } from '@phosphor-icons/react/dist/csr/DownloadSimple'
import { RESET_DOMAINS, getSeedForImpact } from '../../../lib/domainReset'
import {
  SNAPSHOT_MAX_CHARS,
  buildSnapshot,
  snapshotFileName,
  validateSnapshotText,
  type SnapshotCheck,
} from '../../../lib/snapshot'
import { useStoreData } from '../../../store/storeData'
import { Button } from '../../ui'
import { useAdminToast } from '../AdminToast'
import { InlineConfirm } from '../AdminUi'

function ExportImportCard() {
  const {
    products,
    notes,
    bottleSizes,
    promoCodes,
    shippingOptions,
    storefront,
    communityBlends,
    orders,
    applySnapshot,
  } = useStoreData()
  const { notify } = useAdminToast()
  const [text, setText] = useState('')
  const [check, setCheck] = useState<SnapshotCheck | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleExport = () => {
    const file = buildSnapshot({
      products,
      notes,
      bottleSizes,
      promoCodes,
      shippingOptions,
      storefront,
      communityBlends,
      orders,
    })
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = snapshotFileName()
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify(`Data diekspor ke ${link.download}.`)
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > SNAPSHOT_MAX_CHARS) {
      setText('')
      setCheck({ ok: false, errors: ['File terlalu besar. Batas impor sekitar 2 MB.'] })
      return
    }
    setText(await file.text())
    setCheck(null)
  }

  const handleCheck = () => setCheck(validateSnapshotText(text))

  const handleApply = () => {
    if (!check || !check.ok) return
    applySnapshot(check.data)
    notify(`Impor berhasil: ${check.counts.length} bagian data diterapkan.`)
    setText('')
    setCheck(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <section className="admin-card admin-system-card is-stacked" aria-labelledby="system-io-title">
      <div className="admin-system-copy">
        <h2 id="system-io-title">Ekspor dan impor data</h2>
        <p>
          Unduh salinan seluruh data Admin (parfum, bibit, harga botol, promo, kurir, teks toko, resep, dan
          pesanan) sebagai JSON, lalu impor kembali kapan saja. Akun demo dan isi Cart tidak ikut.
        </p>
      </div>

      <div className="admin-io-block">
        <Button type="button" variant="secondary" onClick={handleExport}>
          <DownloadSimpleIcon size={16} aria-hidden="true" /> Ekspor JSON
        </Button>
      </div>

      <div className="admin-io-block">
        <h3 className="admin-section-title">Impor JSON</h3>
        <div className="field">
          <label htmlFor="import-file">Pilih file</label>
          <input
            id="import-file"
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="input admin-file-input"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
        </div>
        <div className="field">
          <label htmlFor="import-text">Atau tempel isi JSON</label>
          <textarea
            id="import-text"
            className="input admin-textarea admin-json-area"
            rows={6}
            spellCheck={false}
            placeholder='{"app": "fresh-and-go-admin", ...}'
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setCheck(null)
            }}
          />
        </div>

        {check && !check.ok && (
          <div className="admin-import-errors" role="alert">
            <strong>Impor ditolak. Tidak ada data yang berubah.</strong>
            <ul>
              {check.errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {check && check.ok && (
          <div className="admin-import-ok" role="status">
            <strong>File valid. Bagian berikut akan menimpa data saat ini:</strong>
            <ul>
              {check.counts.map((c) => (
                <li key={c.key}>
                  {c.label}
                  {c.count !== null ? `: ${c.count}` : ''}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="admin-io-actions">
          <Button type="button" variant="secondary" disabled={!text.trim()} onClick={handleCheck}>
            Periksa data
          </Button>
          {check && check.ok && (
            <InlineConfirm
              triggerLabel="Terapkan impor"
              tone="default"
              message="Data yang diimpor menimpa data Admin saat ini untuk bagian di atas. Lanjutkan?"
              confirmLabel="Ya, terapkan impor"
              onConfirm={handleApply}
            />
          )}
        </div>
      </div>
    </section>
  )
}

function DomainResetCard() {
  const { resetDomain } = useStoreData()
  const { notify } = useAdminToast()
  const seed = useMemo(() => getSeedForImpact(), [])

  return (
    <section className="admin-card admin-domain-card" aria-labelledby="system-domain-title">
      <div className="admin-domain-head">
        <h2 id="system-domain-title">Reset per bagian</h2>
        <p>Kembalikan satu bagian ke data bawaan tanpa menyentuh bagian lain, pesanan, dan akun.</p>
      </div>
      {RESET_DOMAINS.map((domain) => (
        <div className="admin-row admin-domain-row" key={domain.key}>
          <div className="min-w-0 admin-domain-copy">
            <strong>{domain.label}</strong>
            <p className="admin-row-sub">{domain.impact(seed)}</p>
          </div>
          <InlineConfirm
            triggerLabel={`Reset ${domain.label}`}
            triggerIcon={<ArrowCounterClockwiseIcon size={16} aria-hidden="true" />}
            message={`${domain.impact(seed)} Tindakan ini tidak bisa dibatalkan.`}
            confirmLabel={`Ya, reset ${domain.label}`}
            onConfirm={() => {
              resetDomain(domain.key)
              notify(`${domain.label} dikembalikan ke data bawaan.`)
            }}
          />
        </div>
      ))}
    </section>
  )
}

export default function SystemModule() {
  const { resetAllDemoData } = useStoreData()
  const { notify } = useAdminToast()

  return (
    <div className="admin-stack">
      <ExportImportCard />
      <DomainResetCard />

      <section className="admin-card admin-system-card is-danger-zone" aria-labelledby="system-reset-title">
        <div className="admin-system-copy">
          <h2 id="system-reset-title">Zona bahaya: reset data demo</h2>
          <p>
            Mengembalikan pesanan, bibit, kode promo, resep komunitas, akun demo, dan isi Cart ke kondisi
            awal. Kamu akan keluar dari akun Admin. Tindakan ini tidak bisa dibatalkan.
          </p>
        </div>
        <InlineConfirm
          triggerLabel="Reset data demo"
          triggerIcon={<ArrowCounterClockwiseIcon size={16} aria-hidden="true" />}
          message="Semua perubahan Admin dan data demo akan kembali ke kondisi awal. Lanjutkan?"
          confirmLabel="Ya, reset sekarang"
          onConfirm={() => {
            resetAllDemoData()
            notify('Data demo dikembalikan ke kondisi awal.')
          }}
        />
      </section>
    </div>
  )
}
