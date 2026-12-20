import { useMemo, useState } from 'react'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus'
import { pickFilter } from '../../../lib/adminQueue'
import { getPromoPreview } from '../../../lib/promos'
import { useStoreData } from '../../../store/storeData'
import type { PromoCode } from '../../../types'
import { Button } from '../../ui'
import { useAdminToast } from '../AdminToast'
import { AdminSearch, AdminSwitch, AdminToolbar, FilterPills } from '../AdminUi'
import PromoDrawer from './PromoDrawer'

type PromoFilter = 'all' | 'active' | 'inactive' | 'archived'

const FILTERS: Array<{ key: PromoFilter; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'active', label: 'Aktif' },
  { key: 'inactive', label: 'Nonaktif' },
  { key: 'archived', label: 'Arsip' },
]

const TYPE_LABEL: Record<PromoCode['type'], string> = {
  percent: 'Persen',
  fixed: 'Nominal',
  shipping: 'Ongkir',
}

type DrawerState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; code: string }

export default function PromosModule({ initialFilter }: { initialFilter?: string }) {
  const { promoCodes, togglePromoActive, restorePromoCode } = useStoreData()
  const { notify } = useAdminToast()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<PromoFilter>(() =>
    pickFilter<PromoFilter>(initialFilter, FILTERS.map((f) => f.key), 'all'),
  )
  const [drawer, setDrawer] = useState<DrawerState>({ mode: 'closed' })

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('id')
    return promoCodes.filter((p) => {
      if (filter === 'all' && p.archived) return false
      if (filter === 'active' && (!p.active || p.archived)) return false
      if (filter === 'inactive' && (p.active || p.archived)) return false
      if (filter === 'archived' && !p.archived) return false
      if (!q) return true
      return p.code.toLocaleLowerCase('id').includes(q) || p.description.toLocaleLowerCase('id').includes(q)
    })
  }, [promoCodes, filter, query])

  const editing =
    drawer.mode === 'edit' ? (promoCodes.find((p) => p.code === drawer.code) ?? null) : null
  const archivedCount = promoCodes.filter((p) => p.archived).length

  return (
    <div className="admin-stack">
      <AdminToolbar>
        <AdminSearch
          value={query}
          onChange={setQuery}
          label="Cari kode promo"
          placeholder="Cari kode atau deskripsi"
        />
        <Button type="button" className="admin-add-btn" onClick={() => setDrawer({ mode: 'create' })}>
          <PlusIcon size={16} weight="bold" aria-hidden="true" />
          <span>Tambah promo</span>
        </Button>
      </AdminToolbar>
      <FilterPills options={FILTERS} value={filter} onChange={setFilter} label="Filter status promo" />

      <p className="admin-list-meta tabular-nums">
        {filtered.length} promo ditampilkan
        {archivedCount > 0 && filter !== 'archived' ? `, ${archivedCount} di arsip` : ''}
      </p>

      <div className="admin-card">
        {filtered.length === 0 ? (
          <p className="admin-empty">
            {filter === 'archived' ? 'Arsip promo masih kosong.' : 'Tidak ada promo yang cocok.'}
          </p>
        ) : (
          filtered.map((promo) => (
            <div className="admin-row admin-promo-row" key={promo.code}>
              <div className="min-w-0">
                <div className="admin-row-title">
                  <strong className="admin-promo-code">{promo.code}</strong>
                  <span className="fng-editorial-pill">{TYPE_LABEL[promo.type]}</span>
                  {promo.appliesTo === 'custom' && <span className="fng-editorial-pill">Custom</span>}
                  {promo.featured && !promo.archived && <span className="fng-editorial-pill">Beranda</span>}
                  {promo.showInBanner && !promo.archived && (
                    <span className="fng-editorial-pill">Banner</span>
                  )}
                  {promo.archived && (
                    <span className="fng-status-badge is-muted">
                      <span className="fng-status-dot" aria-hidden="true" />
                      Diarsipkan
                    </span>
                  )}
                </div>
                <p className="admin-row-sub">{getPromoPreview(promo)}</p>
              </div>

              <div className="admin-row-actions">
                {promo.archived ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="admin-small-btn"
                    onClick={() => {
                      restorePromoCode(promo.code)
                      notify(`Promo ${promo.code} dipulihkan sebagai nonaktif.`)
                    }}
                  >
                    <ArrowCounterClockwiseIcon size={15} aria-hidden="true" /> Pulihkan
                  </Button>
                ) : (
                  <AdminSwitch
                    checked={promo.active}
                    label={`Promo ${promo.code} aktif`}
                    onText="Aktif"
                    offText="Nonaktif"
                    onChange={(next) => {
                      togglePromoActive(promo.code)
                      notify(`Promo ${promo.code} ${next ? 'diaktifkan' : 'dinonaktifkan'}.`)
                    }}
                  />
                )}
                <Button
                  type="button"
                  variant="secondary"
                  className="admin-small-btn"
                  aria-label={`Ubah promo ${promo.code}`}
                  onClick={() => setDrawer({ mode: 'edit', code: promo.code })}
                >
                  <PencilSimpleIcon size={15} aria-hidden="true" /> Ubah
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {drawer.mode === 'create' && (
        <PromoDrawer key="create" promo={null} onClose={() => setDrawer({ mode: 'closed' })} />
      )}
      {editing && (
        <PromoDrawer
          key={editing.code}
          promo={editing}
          onClose={() => setDrawer({ mode: 'closed' })}
        />
      )}
    </div>
  )
}
