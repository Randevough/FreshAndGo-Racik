import { useMemo, useState } from 'react'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus'
import { pickFilter } from '../../../lib/adminQueue'
import { formatRupiah } from '../../../lib/scentPricing'
import { useStoreData } from '../../../store/storeData'
import { Button } from '../../ui'
import { useAdminToast } from '../AdminToast'
import { AdminSearch, AdminSwitch, AdminToolbar, FilterPills } from '../AdminUi'
import ProductDrawer from './ProductDrawer'

type ProductFilter = 'all' | 'published' | 'draft' | 'archived'

const FILTERS: Array<{ key: ProductFilter; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'published', label: 'Tayang' },
  { key: 'draft', label: 'Draf' },
  { key: 'archived', label: 'Arsip' },
]

type DrawerState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; id: string }

export default function ProductsModule({ initialFilter }: { initialFilter?: string }) {
  const { products, updateProduct, restoreProduct } = useStoreData()
  const { notify } = useAdminToast()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ProductFilter>(() =>
    pickFilter<ProductFilter>(initialFilter, FILTERS.map((f) => f.key), 'all'),
  )
  const [drawer, setDrawer] = useState<DrawerState>({ mode: 'closed' })

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('id')
    return products.filter((p) => {
      if (filter === 'all' && p.archived) return false
      if (filter === 'published' && (!p.published || p.archived)) return false
      if (filter === 'draft' && (p.published || p.archived)) return false
      if (filter === 'archived' && !p.archived) return false
      if (!q) return true
      return `${p.name} ${p.brand} ${p.family}`.toLocaleLowerCase('id').includes(q)
    })
  }, [products, filter, query])

  const editing = drawer.mode === 'edit' ? (products.find((p) => p.id === drawer.id) ?? null) : null
  const archivedCount = products.filter((p) => p.archived).length

  return (
    <div className="admin-stack">
      <AdminToolbar>
        <AdminSearch
          value={query}
          onChange={setQuery}
          label="Cari parfum"
          placeholder="Cari nama, brand, atau family"
        />
        <Button type="button" className="admin-add-btn" onClick={() => setDrawer({ mode: 'create' })}>
          <PlusIcon size={16} weight="bold" aria-hidden="true" />
          <span>Tambah parfum</span>
        </Button>
      </AdminToolbar>
      <FilterPills options={FILTERS} value={filter} onChange={setFilter} label="Filter status parfum" />

      <p className="admin-list-meta tabular-nums">
        {filtered.length} parfum ditampilkan
        {archivedCount > 0 && filter !== 'archived' ? `, ${archivedCount} di arsip` : ''}
      </p>

      <div className="admin-card">
        {filtered.length === 0 ? (
          <p className="admin-empty">
            {filter === 'archived' ? 'Arsip parfum masih kosong.' : 'Tidak ada parfum yang cocok.'}
          </p>
        ) : (
          filtered.map((product) => {
            const prices = product.variants.map((v) => v.price)
            return (
              <div className="admin-row admin-product-row" key={product.id}>
                <div className="min-w-0">
                  <div className="admin-row-title">
                    <strong>{product.name}</strong>
                    <span className="fng-editorial-pill">{product.concentration}</span>
                    {product.archived && (
                      <span className="fng-status-badge is-muted">
                        <span className="fng-status-dot" aria-hidden="true" />
                        Diarsipkan
                      </span>
                    )}
                  </div>
                  <p className="admin-row-sub">
                    {product.brand} / {product.family} / {product.variants.length} ukuran
                    {prices.length > 0 ? ` / mulai ${formatRupiah(Math.min(...prices))}` : ''}
                  </p>
                </div>

                <div className="admin-row-actions">
                  {product.archived ? (
                    <Button
                      type="button"
                      variant="secondary"
                      className="admin-small-btn"
                      onClick={() => {
                        restoreProduct(product.id)
                        notify(`Parfum ${product.name} dipulihkan sebagai draf.`)
                      }}
                    >
                      <ArrowCounterClockwiseIcon size={15} aria-hidden="true" /> Pulihkan
                    </Button>
                  ) : (
                    <AdminSwitch
                      checked={product.published}
                      label={`Parfum ${product.name} tayang`}
                      onText="Tayang"
                      offText="Draf"
                      onChange={(next) => {
                        updateProduct(product.id, { published: next })
                        notify(`${product.name} ${next ? 'tayang di toko' : 'disembunyikan sebagai draf'}.`)
                      }}
                    />
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    className="admin-small-btn"
                    aria-label={`Ubah parfum ${product.name}`}
                    onClick={() => setDrawer({ mode: 'edit', id: product.id })}
                  >
                    <PencilSimpleIcon size={15} aria-hidden="true" /> Ubah
                  </Button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {drawer.mode === 'create' && (
        <ProductDrawer key="create" product={null} onClose={() => setDrawer({ mode: 'closed' })} />
      )}
      {editing && (
        <ProductDrawer key={editing.id} product={editing} onClose={() => setDrawer({ mode: 'closed' })} />
      )}
    </div>
  )
}
