import { useState, type FormEvent } from 'react'
import { ArrowCounterClockwiseIcon as ResetIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { ArrowRightIcon as ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { useAuth } from '../store/auth'
import { ORDER_STATUS_FLOW, useStoreData } from '../store/storeData'
import { formatRupiah } from '../lib/scentPricing'
import { Button, EmptyState, Field } from '../components/ui'
import type { OrderStatus, PromoCode } from '../types'
import '../components/admin/admin.css'

type AdminTab = 'orders' | 'notes' | 'promos'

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

  // Add Promo form state
  const [newCode, setNewCode] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newType, setNewType] = useState<PromoCode['type']>('percent')
  const [newValue, setNewValue] = useState('10')
  const [newMinSubtotal, setNewMinSubtotal] = useState('150000')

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
            Kelola progres pesanan Lab, stok &amp; harga 18 bibit parfum, kode promo, atau reset
            data demo.
          </p>
        </div>
        <Button variant="secondary" onClick={handleReset} className="text-danger">
          <ResetIcon size={16} aria-hidden="true" /> Reset Demo Data
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-xl border bg-surface" style={{ borderColor: 'var(--color-line)' }}>
          <p className="text-xs text-muted">Total Orders</p>
          <strong className="text-2xl">{orders.length}</strong>
        </div>
        <div className="p-4 rounded-xl border bg-surface" style={{ borderColor: 'var(--color-line)' }}>
          <p className="text-xs text-muted">Gross Revenue</p>
          <strong className="text-2xl">{formatRupiah(grossRevenue)}</strong>
        </div>
        <div className="p-4 rounded-xl border bg-surface" style={{ borderColor: 'var(--color-line)' }}>
          <p className="text-xs text-muted">Community Blends</p>
          <strong className="text-2xl">{communityBlends.length}</strong>
        </div>
        <div className="p-4 rounded-xl border bg-surface" style={{ borderColor: 'var(--color-line)' }}>
          <p className="text-xs text-muted">Notes In Stock</p>
          <strong className="text-2xl">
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
        <div className="admin-product-list">
          {orders.length === 0 ? (
            <p className="text-sm text-muted py-6">Belum ada pesanan masuk.</p>
          ) : (
            orders.map((order) => {
              const isDelivered = order.status === 'Delivered'
              return (
                <div className="admin-product-row" key={order.orderId}>
                  <div>
                    <strong>
                      {order.orderId} - {formatRupiah(order.grandTotal)}
                    </strong>
                    <p>
                      {order.shippingAddress.recipient} ({order.shippingAddress.city}) /{' '}
                      {order.items.reduce((s, i) => s + i.quantity, 0)} botol /{' '}
                      {order.paymentMethod}
                    </p>
                  </div>
                  <div className="admin-product-actions flex-wrap items-center">
                    <select
                      aria-label={`Status pesanan ${order.orderId}`}
                      className="input"
                      style={{ width: 'auto', minHeight: 40, padding: '6px 10px' }}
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
                      style={{ minHeight: 40, padding: '6px 12px' }}
                      onClick={() => {
                        advanceOrderStatus(order.orderId)
                        setFeedback(`Status ${order.orderId} dinaikkan ke tahap berikutnya.`)
                      }}
                    >
                      Advance <ArrowRight size={14} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* Tab 2: Notes Stock & Price */}
      {tab === 'notes' && (
        <div className="admin-product-list">
          {notes.map((note) => {
            const draftVal = priceDrafts[note.id] ?? String(note.pricePerMl)
            return (
              <div className="admin-product-row" key={note.id}>
                <div className="flex items-center gap-3">
                  <span
                    style={{ background: note.colorHex, width: 14, height: 14, borderRadius: '50%', flexShrink: 0, border: '1px solid rgb(25 26 23 / 0.15)' }}
                  />
                  <div>
                    <strong>{note.name}</strong>
                    <p>
                      {note.layer.toUpperCase()} / {note.family} / Tier {note.tier} /{' '}
                      {note.inStock ? 'Tersedia' : 'Stok Lab Habis'}
                    </p>
                  </div>
                </div>

                <div className="admin-product-actions flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    aria-label={`Harga per ml untuk ${note.name}`}
                    className="input"
                    style={{ width: 112, minHeight: 40, padding: '6px 10px' }}
                    value={draftVal}
                    onChange={(e) =>
                      setPriceDrafts((prev) => ({ ...prev, [note.id]: e.target.value }))
                    }
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    style={{ minHeight: 40, padding: '6px 12px' }}
                    onClick={() => handleSaveNotePrice(note.id, note.pricePerMl)}
                  >
                    Simpan
                  </Button>
                  <Button
                    type="button"
                    variant={note.inStock ? 'primary' : 'secondary'}
                    style={{ minHeight: 40, padding: '6px 12px' }}
                    onClick={() => {
                      updateNote(note.id, { inStock: !note.inStock })
                      setFeedback(
                        `${note.name} diubah menjadi ${!note.inStock ? 'In Stock' : 'Stok Lab Habis'}.`,
                      )
                    }}
                  >
                    {note.inStock ? 'In Stock' : 'Habis'}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Tab 3: Promo Codes */}
      {tab === 'promos' && (
        <div className="grid gap-8">
          <div className="admin-product-list">
            {promoCodes.map((promo) => (
              <div className="admin-product-row" key={promo.code}>
                <div>
                  <strong>{promo.code}</strong>
                  <p>
                    {promo.description} / Min {formatRupiah(promo.minSubtotal)} / Scope:{' '}
                    {promo.appliesTo}
                  </p>
                </div>
                <div className="admin-product-actions">
                  <Button
                    type="button"
                    variant={promo.active ? 'primary' : 'secondary'}
                    style={{ minHeight: 40, padding: '6px 12px' }}
                    onClick={() => {
                      togglePromoActive(promo.code)
                      setFeedback(
                        `Promo ${promo.code} ${promo.active ? 'dinonaktifkan' : 'diaktifkan'}.`,
                      )
                    }}
                  >
                    {promo.active ? 'Aktif' : 'Nonaktif'}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <form className="admin-form" onSubmit={handleCreatePromo}>
            <h2>Tambah Kode Promo Baru</h2>
            <div className="admin-three">
              <Field
                id="promo-new-code"
                label="Kode Promo"
                placeholder="MISAL: UAS20"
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
                placeholder="Diskon spesial demo UAS"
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