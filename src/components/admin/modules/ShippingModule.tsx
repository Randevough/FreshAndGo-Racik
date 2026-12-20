import { useMemo, useState, type FormEvent } from 'react'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus'
import { pickFilter } from '../../../lib/adminQueue'
import { validateShippingInput, type ShippingField } from '../../../lib/adminInput'
import { formatRupiah } from '../../../lib/scentPricing'
import { useStoreData } from '../../../store/storeData'
import type { ShippingOption } from '../../../types'
import { Button } from '../../ui'
import AdminDrawer from '../AdminDrawer'
import { useAdminToast } from '../AdminToast'
import { AdminSwitch, AdminToolbar, ArchiveDeleteZone, FilterPills, FormField } from '../AdminUi'

type ShippingFilter = 'all' | 'active' | 'inactive' | 'archived'

const FILTERS: Array<{ key: ShippingFilter; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'active', label: 'Aktif' },
  { key: 'inactive', label: 'Nonaktif' },
  { key: 'archived', label: 'Arsip' },
]

const FIELD_IDS: Record<ShippingField, string> = {
  courier: 'ship-courier',
  eta: 'ship-eta',
  cost: 'ship-cost',
}

function ShippingDrawer({ option, onClose }: { option: ShippingOption | null; onClose: () => void }) {
  const {
    addShippingOption,
    updateShippingOption,
    archiveShippingOption,
    restoreShippingOption,
    deleteShippingOption,
  } = useStoreData()
  const { notify } = useAdminToast()
  const isEdit = option !== null
  const archived = !!option?.archived
  const [courier, setCourier] = useState(option?.courier ?? '')
  const [eta, setEta] = useState(option?.eta ?? '')
  const [cost, setCost] = useState(String(option?.cost ?? 15000))
  const [active, setActive] = useState(option ? option.active !== false : true)
  const [errors, setErrors] = useState<Partial<Record<ShippingField, string>>>({})

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found = validateShippingInput({ courier, eta, cost: cost.trim() === '' ? NaN : Number(cost) })
    setErrors(found)
    const first = (Object.keys(found) as ShippingField[])[0]
    if (first) {
      document.getElementById(FIELD_IDS[first])?.focus()
      return
    }
    const fields = {
      courier: courier.trim(),
      eta: eta.trim(),
      cost: Math.round(Number(cost)),
      active: archived ? false : active,
    }
    if (isEdit) {
      updateShippingOption(option.id, fields)
      notify(`Kurir ${fields.courier} disimpan.`)
    } else {
      addShippingOption({ ...fields, archived: false })
      notify(`Kurir ${fields.courier} ditambahkan.`)
    }
    onClose()
  }

  return (
    <AdminDrawer
      title={isEdit ? `Ubah ${option.courier}` : 'Tambah kurir'}
      description="Checkout hanya menampilkan kurir yang aktif."
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="shipping-form">
            {isEdit ? 'Simpan perubahan' : 'Tambah kurir'}
          </Button>
        </>
      }
    >
      <form id="shipping-form" className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-form-section">
          <FormField id="ship-courier" label="Nama kurir" error={errors.courier}>
            {(aria) => (
              <input {...aria} className="input" value={courier} onChange={(e) => setCourier(e.target.value)} />
            )}
          </FormField>
          <FormField id="ship-eta" label="Estimasi tiba" hint="Contoh: 2-4 hari kerja." error={errors.eta}>
            {(aria) => <input {...aria} className="input" value={eta} onChange={(e) => setEta(e.target.value)} />}
          </FormField>
          <FormField id="ship-cost" label="Ongkir (Rp)" error={errors.cost}>
            {(aria) => (
              <input
                {...aria}
                className="input tabular-nums"
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            )}
          </FormField>
          <AdminSwitch
            checked={archived ? false : active}
            disabled={archived}
            label="Kurir aktif"
            onText="Aktif, tampil di Checkout"
            offText="Nonaktif, tidak tampil di Checkout"
            onChange={setActive}
          />
        </div>

        {isEdit && (
          <ArchiveDeleteZone
            archived={archived}
            description="Arsip menyembunyikan kurir dari Checkout tanpa menghapus datanya. Pesanan lama tetap menyimpan kurir yang dipakai."
            deleteMessage={`Hapus ${option.courier} secara permanen? Kurir hilang dari Checkout dan tidak bisa dipulihkan.`}
            onArchive={() => {
              archiveShippingOption(option.id)
              notify(`Kurir ${option.courier} diarsipkan.`)
              onClose()
            }}
            onRestore={() => {
              restoreShippingOption(option.id)
              notify(`Kurir ${option.courier} dipulihkan sebagai nonaktif.`)
              onClose()
            }}
            onDelete={() => {
              deleteShippingOption(option.id)
              notify(`Kurir ${option.courier} dihapus permanen.`)
              onClose()
            }}
          />
        )}
      </form>
    </AdminDrawer>
  )
}

type DrawerState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; id: string }

export default function ShippingModule({ initialFilter }: { initialFilter?: string }) {
  const { shippingOptions, activeShippingOptions, updateShippingOption, restoreShippingOption } =
    useStoreData()
  const { notify } = useAdminToast()
  const [filter, setFilter] = useState<ShippingFilter>(() =>
    pickFilter<ShippingFilter>(initialFilter, FILTERS.map((f) => f.key), 'all'),
  )
  const [drawer, setDrawer] = useState<DrawerState>({ mode: 'closed' })

  const filtered = useMemo(
    () =>
      shippingOptions.filter((s) => {
        const isActive = s.active !== false && !s.archived
        if (filter === 'all') return !s.archived
        if (filter === 'active') return isActive
        if (filter === 'inactive') return !isActive && !s.archived
        return !!s.archived
      }),
    [shippingOptions, filter],
  )

  const editing = drawer.mode === 'edit' ? (shippingOptions.find((s) => s.id === drawer.id) ?? null) : null

  return (
    <div className="admin-stack">
      <AdminToolbar>
        <span className="admin-toolbar-label">{activeShippingOptions.length} kurir aktif di Checkout</span>
        <Button type="button" className="admin-add-btn" onClick={() => setDrawer({ mode: 'create' })}>
          <PlusIcon size={16} weight="bold" aria-hidden="true" />
          <span>Tambah kurir</span>
        </Button>
      </AdminToolbar>
      <FilterPills options={FILTERS} value={filter} onChange={setFilter} label="Filter status kurir" />

      {activeShippingOptions.length === 0 && (
        <div className="admin-notice" role="alert">
          <strong>Tidak ada kurir aktif</strong>
          <span>Checkout menampilkan pesan kosong dan tombol bayar dinonaktifkan sampai ada kurir aktif.</span>
        </div>
      )}

      <div className="admin-card">
        {filtered.length === 0 ? (
          <p className="admin-empty">
            {filter === 'archived' ? 'Arsip kurir masih kosong.' : 'Belum ada kurir di daftar ini.'}
          </p>
        ) : (
          filtered.map((option) => (
            <div className="admin-row" key={option.id}>
              <div className="min-w-0">
                <div className="admin-row-title">
                  <strong>{option.courier}</strong>
                  {option.archived && (
                    <span className="fng-status-badge is-muted">
                      <span className="fng-status-dot" aria-hidden="true" />
                      Diarsipkan
                    </span>
                  )}
                </div>
                <p className="admin-row-sub tabular-nums">
                  Estimasi {option.eta} / {formatRupiah(option.cost)}
                </p>
              </div>
              <div className="admin-row-actions">
                {option.archived ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="admin-small-btn"
                    onClick={() => {
                      restoreShippingOption(option.id)
                      notify(`Kurir ${option.courier} dipulihkan sebagai nonaktif.`)
                    }}
                  >
                    <ArrowCounterClockwiseIcon size={15} aria-hidden="true" /> Pulihkan
                  </Button>
                ) : (
                  <AdminSwitch
                    checked={option.active !== false}
                    label={`Kurir ${option.courier} aktif`}
                    onText="Aktif"
                    offText="Nonaktif"
                    onChange={(next) => {
                      updateShippingOption(option.id, { active: next })
                      notify(`Kurir ${option.courier} ${next ? 'diaktifkan' : 'dinonaktifkan'}.`)
                    }}
                  />
                )}
                <Button
                  type="button"
                  variant="secondary"
                  className="admin-small-btn"
                  aria-label={`Ubah kurir ${option.courier}`}
                  onClick={() => setDrawer({ mode: 'edit', id: option.id })}
                >
                  <PencilSimpleIcon size={15} aria-hidden="true" /> Ubah
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {drawer.mode === 'create' && (
        <ShippingDrawer key="create" option={null} onClose={() => setDrawer({ mode: 'closed' })} />
      )}
      {editing && (
        <ShippingDrawer key={editing.id} option={editing} onClose={() => setDrawer({ mode: 'closed' })} />
      )}
    </div>
  )
}
