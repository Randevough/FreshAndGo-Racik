import { useEffect, useMemo, useState } from 'react'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus'
import { pickFilter } from '../../../lib/adminQueue'
import { MIN_BOTTLE_BASE_PRICE, MIN_NOTE_PRICE_PER_ML } from '../../../lib/adminInput'
import { formatLayerLabel, formatRupiah } from '../../../lib/scentPricing'
import { useStoreData } from '../../../store/storeData'
import type { BottleSizeConfig, NoteLayer, PerfumeNote } from '../../../types'
import { Button } from '../../ui'
import { useAdminToast } from '../AdminToast'
import { AdminSearch, AdminSwitch, AdminToolbar, FilterPills } from '../AdminUi'
import NoteDrawer from './NoteDrawer'

type LayerFilter = 'all' | NoteLayer | 'soldout' | 'archived'

const LAYER_FILTERS: Array<{ key: LayerFilter; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'top', label: 'Top' },
  { key: 'middle', label: 'Heart' },
  { key: 'base', label: 'Base' },
  { key: 'soldout', label: 'Habis' },
  { key: 'archived', label: 'Nonaktif' },
]

function BottleBaseRow({ bottle }: { bottle: BottleSizeConfig }) {
  const { updateBottleBasePrice } = useStoreData()
  const { notify } = useAdminToast()
  const [draft, setDraft] = useState(String(bottle.basePrice))

  useEffect(() => {
    setDraft(String(bottle.basePrice))
  }, [bottle.basePrice])

  const commit = () => {
    if (draft.trim() === String(bottle.basePrice)) return
    const parsed = Number(draft)
    if (!draft.trim() || !Number.isFinite(parsed) || parsed < MIN_BOTTLE_BASE_PRICE) {
      setDraft(String(bottle.basePrice))
      notify(`Harga dasar minimal ${formatRupiah(MIN_BOTTLE_BASE_PRICE)}.`, 'error')
      return
    }
    const rounded = Math.round(parsed)
    updateBottleBasePrice(bottle.sizeMl, rounded)
    setDraft(String(rounded))
    notify(`Harga dasar botol ${bottle.sizeMl} ml disimpan: ${formatRupiah(rounded)}.`)
  }

  return (
    <label className="admin-bottle-field">
      <span className="admin-bottle-size">{bottle.sizeMl} ml</span>
      <span className="admin-price-field">
        <span className="admin-price-unit" aria-hidden="true">
          Rp
        </span>
        <input
          type="number"
          inputMode="numeric"
          min={MIN_BOTTLE_BASE_PRICE}
          step={1000}
          aria-label={`Harga dasar botol ${bottle.sizeMl} ml`}
          className="admin-price-input admin-price-wide tabular-nums"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commit()
            } else if (e.key === 'Escape') {
              setDraft(String(bottle.basePrice))
            }
          }}
        />
      </span>
    </label>
  )
}

function BottlePricingCard() {
  const { bottleSizes } = useStoreData()
  return (
    <section className="admin-card admin-bottle-card" aria-labelledby="bottle-pricing-title">
      <div className="admin-bottle-copy">
        <h3 id="bottle-pricing-title">Harga dasar botol Scent Lab</h3>
        <p>
          Biaya kemasan per ukuran. Dipakai di Scent Lab, Community, 1-Click Buy, dan Cart. Tersimpan saat
          menekan Enter atau keluar dari kolom.
        </p>
      </div>
      <div className="admin-bottle-fields">
        {bottleSizes.map((b) => (
          <BottleBaseRow key={b.sizeMl} bottle={b} />
        ))}
      </div>
    </section>
  )
}

function NoteRow({ note, onEdit }: { note: PerfumeNote; onEdit: () => void }) {
  const { updateNote, restoreNote } = useStoreData()
  const { notify } = useAdminToast()
  const [draft, setDraft] = useState(String(note.pricePerMl))

  useEffect(() => {
    setDraft(String(note.pricePerMl))
  }, [note.pricePerMl])

  // Auto-save on Enter or blur. Unchanged values are ignored.
  const commit = () => {
    if (draft.trim() === String(note.pricePerMl)) return
    const parsed = Number(draft)
    if (!draft.trim() || !Number.isFinite(parsed) || parsed < MIN_NOTE_PRICE_PER_ML) {
      setDraft(String(note.pricePerMl))
      notify(`Harga per ml minimal ${formatRupiah(MIN_NOTE_PRICE_PER_ML)}.`, 'error')
      return
    }
    const rounded = Math.round(parsed)
    updateNote(note.id, { pricePerMl: rounded })
    setDraft(String(rounded))
    notify(`Harga ${note.name} disimpan: ${formatRupiah(rounded)}/ml.`)
  }

  return (
    <div className="admin-row admin-note-row">
      <div className="admin-note-info">
        <span className="admin-note-dot" style={{ background: note.colorHex }} aria-hidden="true" />
        <div className="min-w-0">
          <div className="admin-row-title">
            <strong>{note.name}</strong>
            {note.tier === 'reserve' && <span className="fng-editorial-pill">Reserve</span>}
            {note.archived && (
              <span className="fng-status-badge is-muted">
                <span className="fng-status-dot" aria-hidden="true" />
                Nonaktif
              </span>
            )}
          </div>
          <p className="admin-row-sub">
            {formatLayerLabel(note.layer, 'short')} / {note.family}
          </p>
        </div>
      </div>

      <div className="admin-row-actions">
        <label className="admin-price-field">
          <span className="admin-price-unit" aria-hidden="true">
            Rp
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={MIN_NOTE_PRICE_PER_ML}
            step={500}
            aria-label={`Harga per ml untuk ${note.name}`}
            className="admin-price-input tabular-nums"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commit()
              } else if (e.key === 'Escape') {
                setDraft(String(note.pricePerMl))
              }
            }}
          />
          <span className="admin-price-unit" aria-hidden="true">
            /ml
          </span>
        </label>
        <AdminSwitch
          checked={note.inStock}
          label={`Stok ${note.name}`}
          onText="Tersedia"
          offText="Habis"
          onChange={(next) => {
            updateNote(note.id, { inStock: next })
            notify(`${note.name} ${next ? 'tersedia kembali' : 'ditandai habis'}.`)
          }}
        />
        {note.archived && (
          <Button
            type="button"
            variant="secondary"
            className="admin-small-btn"
            onClick={() => {
              restoreNote(note.id)
              notify(`Bibit ${note.name} diaktifkan kembali.`)
            }}
          >
            <ArrowCounterClockwiseIcon size={15} aria-hidden="true" /> Aktifkan
          </Button>
        )}
        <Button
          type="button"
          variant="secondary"
          className="admin-small-btn"
          aria-label={`Ubah bibit ${note.name}`}
          onClick={onEdit}
        >
          <PencilSimpleIcon size={15} aria-hidden="true" /> Ubah
        </Button>
      </div>
    </div>
  )
}

type DrawerState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; id: string }

export default function NotesModule({ initialFilter }: { initialFilter?: string }) {
  const { notes } = useStoreData()
  const [query, setQuery] = useState('')
  const [layer, setLayer] = useState<LayerFilter>(() =>
    pickFilter<LayerFilter>(initialFilter, LAYER_FILTERS.map((f) => f.key), 'all'),
  )
  const [drawer, setDrawer] = useState<DrawerState>({ mode: 'closed' })

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('id')
    return notes.filter((note) => {
      if (layer === 'archived') {
        if (!note.archived) return false
      } else {
        if (note.archived) return false
        if (layer === 'soldout') {
          if (note.inStock) return false
        } else if (layer !== 'all' && note.layer !== layer) return false
      }
      if (!q) return true
      return (
        note.name.toLocaleLowerCase('id').includes(q) ||
        note.family.toLocaleLowerCase('id').includes(q) ||
        note.tier.toLocaleLowerCase('id').includes(q)
      )
    })
  }, [notes, layer, query])

  const editing = drawer.mode === 'edit' ? (notes.find((n) => n.id === drawer.id) ?? null) : null
  const activeCount = notes.filter((n) => !n.archived).length

  return (
    <div className="admin-stack">
      <BottlePricingCard />

      <AdminToolbar>
        <AdminSearch
          value={query}
          onChange={setQuery}
          label="Cari bibit"
          placeholder="Cari nama, family, atau tier"
        />
        <Button type="button" className="admin-add-btn" onClick={() => setDrawer({ mode: 'create' })}>
          <PlusIcon size={16} weight="bold" aria-hidden="true" />
          <span>Tambah bibit</span>
        </Button>
      </AdminToolbar>
      <FilterPills options={LAYER_FILTERS} value={layer} onChange={setLayer} label="Filter layer bibit" />

      <p className="admin-list-meta tabular-nums">
        {filtered.length} bibit ditampilkan dari {activeCount} aktif. Harga tersimpan saat menekan Enter atau
        keluar dari kolom.
      </p>

      <div className="admin-card">
        {filtered.length === 0 ? (
          <p className="admin-empty">
            {layer === 'archived' ? 'Tidak ada bibit nonaktif.' : 'Tidak ada bibit yang cocok dengan filter.'}
          </p>
        ) : (
          filtered.map((note) => (
            <NoteRow key={note.id} note={note} onEdit={() => setDrawer({ mode: 'edit', id: note.id })} />
          ))
        )}
      </div>

      {drawer.mode === 'create' && (
        <NoteDrawer key="create" note={null} onClose={() => setDrawer({ mode: 'closed' })} />
      )}
      {editing && (
        <NoteDrawer key={editing.id} note={editing} onClose={() => setDrawer({ mode: 'closed' })} />
      )}
    </div>
  )
}
