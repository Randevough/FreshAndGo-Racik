import { useMemo, useState } from 'react'
import { SlidersHorizontalIcon } from '@phosphor-icons/react/dist/csr/SlidersHorizontal'
import { pickFilter } from '../../../lib/adminQueue'
import { useStoreData } from '../../../store/storeData'
import type { CommunityBlend } from '../../../types'
import { Button } from '../../ui'
import AdminDrawer from '../AdminDrawer'
import { useAdminToast } from '../AdminToast'
import { AdminSearch, AdminSwitch, AdminToolbar, ArchiveDeleteZone, FilterPills } from '../AdminUi'

type BlendFilter = 'all' | 'visible' | 'hidden' | 'featured'

const FILTERS: Array<{ key: BlendFilter; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'visible', label: 'Tampil' },
  { key: 'hidden', label: 'Disembunyikan' },
  { key: 'featured', label: 'Unggulan' },
]

function BlendDrawer({ blend, onClose }: { blend: CommunityBlend; onClose: () => void }) {
  const { notes, setBlendHidden, setBlendFeatured, deleteCommunityBlend } = useStoreData()
  const { notify } = useAdminToast()
  const noteName = (id: string) => notes.find((n) => n.id === id)?.name ?? id
  const slots = [
    { label: 'Top', slot: blend.composition.top },
    { label: 'Heart', slot: blend.composition.middle },
    { label: 'Base', slot: blend.composition.base },
  ]

  return (
    <AdminDrawer
      title={blend.name}
      description={`Racikan ${blend.creatorHandle}`}
      onClose={onClose}
      footer={
        <Button type="button" variant="secondary" onClick={onClose}>
          Tutup
        </Button>
      }
    >
      <div className="admin-form">
        <section className="admin-form-section" aria-label="Detail resep">
          <p className="admin-hint">{blend.description || 'Tanpa deskripsi.'}</p>
          <dl className="admin-dl">
            {slots.map(({ label, slot }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {noteName(slot.noteId)} <span className="tabular-nums">({slot.pct}%)</span>
                </dd>
              </div>
            ))}
            <div>
              <dt>Rekomendasi</dt>
              <dd>
                {blend.recommendedSize} ml / {blend.recommendedConcentration}
              </dd>
            </div>
            <div>
              <dt>Statistik</dt>
              <dd className="tabular-nums">
                {blend.likes} suka / {blend.purchaseCount} terjual
              </dd>
            </div>
          </dl>
        </section>

        <div className="admin-form-section">
          <AdminSwitch
            checked={!!blend.featured}
            disabled={!!blend.hidden}
            label="Unggulkan resep"
            onText="Unggulan, tampil paling atas"
            offText="Bukan unggulan"
            onChange={(next) => {
              setBlendFeatured(blend.id, next)
              notify(`${blend.name} ${next ? 'diunggulkan' : 'tidak lagi diunggulkan'}.`)
            }}
          />
        </div>

        <ArchiveDeleteZone
          archived={!!blend.hidden}
          archiveLabel="Sembunyikan"
          restoreLabel="Tampilkan kembali"
          description="Resep tersembunyi hilang dari Beranda, Community, 1-Click Buy, dan tautan remix. Riwayat pesanan tetap utuh."
          deleteMessage={`Hapus ${blend.name} secara permanen? Resep hilang dari semua halaman dan item di Cart akan dilepas. Pesanan lama tetap menyimpan salinan resep.`}
          onArchive={() => {
            setBlendHidden(blend.id, true)
            setBlendFeatured(blend.id, false)
            notify(`Resep ${blend.name} disembunyikan.`)
            onClose()
          }}
          onRestore={() => {
            setBlendHidden(blend.id, false)
            notify(`Resep ${blend.name} tampil kembali.`)
            onClose()
          }}
          onDelete={() => {
            deleteCommunityBlend(blend.id)
            notify(`Resep ${blend.name} dihapus permanen.`)
            onClose()
          }}
        />
      </div>
    </AdminDrawer>
  )
}

export default function CommunityModule({ initialFilter }: { initialFilter?: string }) {
  const { communityBlends, setBlendHidden, setBlendFeatured } = useStoreData()
  const { notify } = useAdminToast()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<BlendFilter>(() =>
    pickFilter<BlendFilter>(initialFilter, FILTERS.map((f) => f.key), 'all'),
  )
  const [openId, setOpenId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('id')
    return communityBlends.filter((b) => {
      if (filter === 'visible' && b.hidden) return false
      if (filter === 'hidden' && !b.hidden) return false
      if (filter === 'featured' && !b.featured) return false
      if (!q) return true
      return `${b.name} ${b.creatorHandle}`.toLocaleLowerCase('id').includes(q)
    })
  }, [communityBlends, filter, query])

  const open = openId ? (communityBlends.find((b) => b.id === openId) ?? null) : null
  const hiddenCount = communityBlends.filter((b) => b.hidden).length

  return (
    <div className="admin-stack">
      <AdminToolbar>
        <AdminSearch
          value={query}
          onChange={setQuery}
          label="Cari resep"
          placeholder="Cari nama resep atau kreator"
        />
      </AdminToolbar>
      <FilterPills options={FILTERS} value={filter} onChange={setFilter} label="Filter moderasi resep" />

      <p className="admin-list-meta tabular-nums">
        {filtered.length} dari {communityBlends.length} resep
        {hiddenCount > 0 ? `, ${hiddenCount} disembunyikan` : ''}
      </p>

      <div className="admin-card">
        {filtered.length === 0 ? (
          <p className="admin-empty">Tidak ada resep yang cocok.</p>
        ) : (
          filtered.map((blend) => (
            <div className="admin-row" key={blend.id}>
              <div className="min-w-0">
                <div className="admin-row-title">
                  <strong>{blend.name}</strong>
                  {blend.isRemix && <span className="fng-editorial-pill">Remix</span>}
                  {blend.featured && !blend.hidden && <span className="fng-editorial-pill">Unggulan</span>}
                  {blend.hidden && (
                    <span className="fng-status-badge is-muted">
                      <span className="fng-status-dot" aria-hidden="true" />
                      Disembunyikan
                    </span>
                  )}
                </div>
                <p className="admin-row-sub tabular-nums">
                  {blend.creatorHandle} / {blend.dominantFamily} / {blend.likes} suka / {blend.purchaseCount}{' '}
                  terjual
                </p>
              </div>
              <div className="admin-row-actions">
                <AdminSwitch
                  checked={!blend.hidden}
                  label={`Resep ${blend.name} tampil`}
                  onText="Tampil"
                  offText="Tersembunyi"
                  onChange={(next) => {
                    setBlendHidden(blend.id, !next)
                    if (!next) setBlendFeatured(blend.id, false)
                    notify(`Resep ${blend.name} ${next ? 'tampil kembali' : 'disembunyikan'}.`)
                  }}
                />
                <AdminSwitch
                  checked={!!blend.featured}
                  disabled={!!blend.hidden}
                  label={`Resep ${blend.name} unggulan`}
                  onText="Unggulan"
                  offText="Biasa"
                  onChange={(next) => {
                    setBlendFeatured(blend.id, next)
                    notify(`${blend.name} ${next ? 'diunggulkan' : 'tidak lagi diunggulkan'}.`)
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="admin-small-btn"
                  aria-label={`Kelola resep ${blend.name}`}
                  onClick={() => setOpenId(blend.id)}
                >
                  <SlidersHorizontalIcon size={15} aria-hidden="true" /> Kelola
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {open && <BlendDrawer key={open.id} blend={open} onClose={() => setOpenId(null)} />}
    </div>
  )
}
