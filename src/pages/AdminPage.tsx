import { useMemo, useState, type FormEvent } from 'react'
import { ArrowCounterClockwiseIcon as ResetIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { ArrowRightIcon as ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { MagnifyingGlassIcon as Search } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { XIcon as X } from '@phosphor-icons/react/dist/csr/X'
import { useAuth } from '../store/auth'
import { ORDER_STATUS_FLOW, useStoreData } from '../store/storeData'
import { formatConcentrationTag, formatLayerLabel, formatRupiah } from '../lib/scentPricing'
import { Button, EmptyState, Field } from '../components/ui'
import type { NoteLayer, OrderStatus, PromoCode } from '../types'
import '../components/admin/admin.css'

type AdminTab = 'orders' | 'notes' | 'promos'

const NOTE_LAYER_FILTERS: Array<{ key: 'all' | NoteLayer; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'top', label: 'Top' },
  { key: 'middle', label: 'Heart' },
  { key: 'base', label: 'Base' },
]

function getOrderStatusTone(status: OrderStatus): string {
  if (status === 'Delivered') return 'is-success'
  if (status === 'Shipped' || status === 'Quality Check') return 'is-info'
  return 'is-active'
}

export default function AdminPage() {
  const { currentUser, loginAsDemo } = useAuth()
  const {
    orders,
    notes,
    communityBlends,
    promoCodes,
    updateOrderStatus,
    advanceOrderStatus,
    updateNote,
    togglePromoActive,
    addPromoCode,
    resetAllDemoData,
  } = useStoreData()

  const [tab, setTab] = useState<AdminTab>('orders')
  const [feedback, setFeedback] = useState('')
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({})

  // Tab 2: Notes search & layer filter
  const [noteQuery, setNoteQuery] = useState('')
  const [noteLayer, setNoteLayer] = useState<'all' | NoteLayer>('all')

  // Add Promo form state
  const [newCode, setNewCode] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newType, setNewType] = useState<PromoCode['type']>('percent')
  const [newValue, setNewValue] = useState('10')
  const [newMinSubtotal, setNewMinSubtotal] = useState('150000')

  const filteredNotes = useMemo(() => {
    const q = noteQuery.trim().toLocaleLowerCase('id')
    return notes.filter((note) => {
      if (noteLayer !== 'all' && note.layer !== noteLayer) return false
      if (!q) return true
      return (
        note.name.toLocaleLowerCase('id').includes(q) ||
        note.family.toLocaleLowerCase('id').includes(q) ||
        note.tier.toLocaleLowerCase('id').includes(q)
      )
    })
  }, [notes, noteLayer, noteQuery])

  if (currentUser?.role !== 'admin') {
    return (
      <section className="wrap page-section admin-page">
        <EmptyState title="Akses Mini Admin Panel">
          <p className="mb-6 text-muted">
            Halaman ini hanya tersedia untuk akun Admin. Gunakan 1-klik di bawah untuk masuk
            sebagai Admin Lab Demo.
          </p>
          <Button onClick={() => loginAsDemo('user-admin')}>Masuk sebagai Admin Demo</Button>
        </EmptyState>
      </section>
    )
  }

  const grossRevenue = orders.reduce((sum, o) => sum + o.grandTotal, 0)
  const inStockNotes = notes.filter((n) => n.inStock).length

  const handleReset = () => {
    if (window.confirm('Reset seluruh data demo ke kondisi awal?')) {
      resetAllDemoData()
      setPriceDrafts({})
      setFeedback('Seluruh data demo (fng_perfume_v1_*) berhasil direset ke kondisi awal.')
    }
  }

  const handleSaveNotePrice = (noteId: string, fallbackPrice: number) => {
    const raw = priceDrafts[noteId]
    const parsed = Number(raw ?? fallbackPrice)
    if (!Number.isFinite(parsed) || parsed < 1000) {
      setFeedback('Harga per ml minimal Rp 1.000.')
      return
    }
    updateNote(noteId, { pricePerMl: Math.round(parsed) })
    setFeedback(`Harga bibit diperbarui ke ${formatRupiah(parsed)}/ml (live di Scent Lab & Community).`)
  }

  const handleCreatePromo = (e: FormEvent) => {
    e.preventDefault()
    const valueNum = Number(newValue)
    const minNum = Number(newMinSubtotal)
    if (!newCode.trim() || !Number.isFinite(valueNum) || valueNum <= 0) {
      setFeedback('Lengkapi kode promo dan nilai diskon yang valid.')
      return
    }
    const res = addPromoCode({
      code: newCode.trim().toUpperCase(),
      description: newDesc.trim() || `Promo ${newCode.trim().toUpperCase()}`,
      type: newType,
      value: valueNum,
      minSubtotal: Number.isFinite(minNum) && minNum >= 0 ? minNum : 0,
      maxDiscount: newType === 'percent' ? 75000 : valueNum,
      appliesTo: newType === 'shipping' ? 'shipping' : 'all',
      active: true,
    })
    if (!res.ok) {
      setFeedback(res.error ?? 'Gagal menambahkan kode promo.')
      return
    }
    setNewCode('')
    setNewDesc('')
    setFeedback(`Kode promo ${newCode.trim().toUpperCase()} berhasil ditambahkan.`)
  }

  return (
    <section className="wrap page-section admin-page">
      <div className="section-head">
        <div>
          <h1>Mini Admin Panel</h1>
          <p>
            Kelola progres pesanan Lab, stok &amp; harga {notes.length} bibit parfum, kode promo,
            atau reset data demo.
          </p>
        </div>
        <Button variant="secondary" onClick={handleReset} className="text-danger">
          <ResetIcon size={16} aria-hidden="true" /> Reset Demo Data
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <p className="admin-kpi-label">Total Orders</p>
          <strong className="admin-kpi-value">{orders.length}</strong>
        </div>
        <div className="admin-kpi-card">
          <p className="admin-kpi-label">Gross Revenue</p>
          <strong className="admin-kpi-value">{formatRupiah(grossRevenue)}</strong>
        </div>
        <div className="admin-kpi-card">
          <p className="admin-kpi-label">Community Blends</p>
          <strong className="admin-kpi-value">{communityBlends.length}</strong>
        </div>
        <div className="admin-kpi-card">
          <p className="admin-kpi-label">Notes In Stock</p>
          <strong className="admin-kpi-value">
            {inStockNotes}/{notes.length}
          </strong>
        </div>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Tab Mini Admin">
        <button
          type="button"
          role="tab"
          aria-pressed={tab === 'orders'}
          onClick={() => setTab('orders')}
        >
          Pesanan ({orders.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-pressed={tab === 'notes'}
          onClick={() => setTab('notes')}
        >
          Bibit &amp; Harga ({notes.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-pressed={tab === 'promos'}
          onClick={() => setTab('promos')}
        >
          Kode Promo ({promoCodes.length})
        </button>
      </div>

      <p className="admin-feedback" role="status" aria-live="polite">
        {feedback}
      </p>

      {/* Tab 1: Orders */}
      {tab === 'orders' && (
        <div className="admin-orders-list">
          {orders.length === 0 ? (
            <div className="admin-list-card p-6">
              <p className="text-sm text-muted">Belum ada pesanan masuk.</p>
            </div>
          ) : (
            orders.map((order) => {
              const isDelivered = order.status === 'Delivered'
              const bottleCount = order.items.reduce((s, i) => s + i.quantity, 0)
              return (
                <article className="admin-order-card" key={order.orderId}>
                  <div className="admin-order-head">
                    <div className="admin-order-id-wrap">
                      <strong className="admin-order-id tabular-nums">{order.orderId}</strong>
                      <span className={`fng-status-badge ${getOrderStatusTone(order.status)}`}>
                        <span className="fng-status-dot" aria-hidden="true" />
                        {order.status}
                      </span>
                    </div>
                    <strong className="admin-order-total tabular-nums">
                      {formatRupiah(order.grandTotal)}
                    </strong>
                  </div>

                  <p className="admin-order-meta">
                    {order.shippingAddress.recipient} ({order.shippingAddress.city}) / {bottleCount}{' '}
                    botol / {order.paymentMethod} / {order.shippingOption.courier}
                  </p>

                  <div className="admin-order-items" aria-label={`Item pesanan ${order.orderId}`}>
                    {order.items.map((item) => (
                      <div className="admin-order-item-row" key={item.cartItemId}>
                        <span className="admin-order-item-name">
                          {item.name} ({item.sizeMl} ml, {formatConcentrationTag(item.concentration)})
                        </span>
                        <span className="admin-order-item-qty tabular-nums">
                          {item.quantity}x {formatRupiah(item.unitPrice)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="admin-order-foot">
                    <span className="editorial-eyebrow">Update Progres Lab</span>
                    <div className="admin-order-controls">
                      <select
                        aria-label={`Status pesanan ${order.orderId}`}
                        className="input admin-status-select"
                        value={order.status}
                        onChange={(e) => {
                          const next = e.target.value as OrderStatus
                          updateOrderStatus(order.orderId, next)
                          setFeedback(`Status ${order.orderId} diubah ke ${next}.`)
                        }}
                      >
                        {ORDER_STATUS_FLOW.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={isDelivered}
                        className="admin-advance-btn"
                        onClick={() => {
                          advanceOrderStatus(order.orderId)
                          setFeedback(`Status ${order.orderId} dinaikkan ke tahap berikutnya.`)
                        }}
                      >
                        Advance <ArrowRight size={14} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </article>
              )
            })
          )}
        </div>
      )}

      {/* Tab 2: Notes Stock & Price */}
      {tab === 'notes' && (
        <div className="grid gap-4">
          <div className="admin-notes-toolbar">
            <div className="admin-search-box">
              <Search size={16} aria-hidden="true" className="admin-search-icon" />
              <input
                type="search"
                className="input admin-search-input"
                aria-label="Cari bibit parfum"
                placeholder="Cari nama bibit, family, atau tier..."
                value={noteQuery}
                onChange={(e) => setNoteQuery(e.target.value)}
              />
              {noteQuery && (
                <button
                  type="button"
                  className="admin-search-clear"
                  aria-label="Hapus pencarian bibit"
                  onClick={() => setNoteQuery('')}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="admin-filter-pills" role="group" aria-label="Filter layer bibit">
              {NOTE_LAYER_FILTERS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className="admin-filter-pill"
                  aria-pressed={noteLayer === item.key}
                  onClick={() => setNoteLayer(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted tabular-nums">
            Menampilkan {filteredNotes.length} dari {notes.length} bibit aroma
          </p>

          <div className="admin-list-card">
            {filteredNotes.length === 0 ? (
              <p className="text-sm text-muted p-6">Tidak ada bibit yang cocok dengan filter.</p>
            ) : (
              filteredNotes.map((note) => {
                const draftVal = priceDrafts[note.id] ?? String(note.pricePerMl)
                return (
                  <div className="admin-product-row" key={note.id}>
                    <div className="admin-note-info">
                      <span
                        className="admin-note-dot"
                        style={{ background: note.colorHex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                          <strong>{note.name}</strong>
                          {note.tier === 'reserve' && (
                            <span className="fng-editorial-pill">Reserve</span>
                          )}
                        </div>
                        <p>
                          {formatLayerLabel(note.layer, 'short')} / {note.family}
                        </p>
                      </div>
                    </div>

                    <div className="admin-product-actions">
                      <div className="admin-price-field">
                        <span className="admin-price-unit" aria-hidden="true">
                          Rp
                        </span>
                        <input
                          type="number"
                          min={1000}
                          step={500}
                          aria-label={`Harga per ml untuk ${note.name}`}
                          className="admin-price-input tabular-nums"
                          value={draftVal}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({ ...prev, [note.id]: e.target.value }))
                          }
                        />
                        <span className="admin-price-unit" aria-hidden="true">
                          /ml
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        className="admin-save-btn"
                        onClick={() => handleSaveNotePrice(note.id, note.pricePerMl)}
                      >
                        Simpan
                      </Button>
                      <button
                        type="button"
                        className={`admin-toggle-pill ${note.inStock ? 'is-active' : 'is-inactive'}`}
                        aria-pressed={note.inStock}
                        onClick={() => {
                          updateNote(note.id, { inStock: !note.inStock })
                          setFeedback(
                            `${note.name} diubah menjadi ${!note.inStock ? 'In Stock' : 'Stok Lab Habis'}.`,
                          )
                        }}
                      >
                        <span className="admin-toggle-dot" aria-hidden="true" />
                        {note.inStock ? 'In Stock' : 'Habis'}
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Promo Codes */}
      {tab === 'promos' && (
        <div className="grid gap-6">
          <div className="admin-list-card">
            {promoCodes.map((promo) => (
              <div className="admin-product-row" key={promo.code}>
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <strong className="admin-promo-code">{promo.code}</strong>
                    <span className="fng-editorial-pill">{promo.appliesTo}</span>
                  </div>
                  <p>
                    {promo.description} / Min {formatRupiah(promo.minSubtotal)}
                  </p>
                </div>
                <div className="admin-product-actions">
                  <button
                    type="button"
                    className={`admin-toggle-pill ${promo.active ? 'is-active' : 'is-inactive'}`}
                    aria-pressed={promo.active}
                    onClick={() => {
                      togglePromoActive(promo.code)
                      setFeedback(
                        `Promo ${promo.code} ${promo.active ? 'dinonaktifkan' : 'diaktifkan'}.`,
                      )
                    }}
                  >
                    <span className="admin-toggle-dot" aria-hidden="true" />
                    {promo.active ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form className="admin-form-card" onSubmit={handleCreatePromo}>
            <div className="admin-form-head">
              <h3>Tambah Kode Promo Baru</h3>
              <p>Kode aktif langsung bisa dipakai di Cart dan Checkout.</p>
            </div>
            <div className="admin-three">
              <Field
                id="promo-new-code"
                label="Kode Promo"
                placeholder="MISAL: ATELIER20"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                required
              />
              <div className="field">
                <label htmlFor="promo-new-type">Tipe Diskon</label>
                <select
                  id="promo-new-type"
                  className="input"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as PromoCode['type'])}
                >
                  <option value="percent">Persen (%)</option>
                  <option value="fixed">Nominal (Rp)</option>
                  <option value="shipping">Gratis Ongkir (Rp)</option>
                </select>
              </div>
              <Field
                id="promo-new-value"
                label={newType === 'percent' ? 'Persentase (%)' : 'Nominal (Rp)'}
                type="number"
                min={1}
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                required
              />
            </div>
            <div className="admin-two">
              <Field
                id="promo-new-min"
                label="Minimal Subtotal (Rp)"
                type="number"
                min={0}
                step={10000}
                value={newMinSubtotal}
                onChange={(e) => setNewMinSubtotal(e.target.value)}
              />
              <Field
                id="promo-new-desc"
                label="Deskripsi Singkat"
                placeholder="Diskon spesial member baru"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
            </div>
            <Button type="submit">Tambah Kode Promo</Button>
          </form>
        </div>
      )}
    </section>
  )
}