import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { PrinterIcon } from '@phosphor-icons/react/dist/csr/Printer'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import { CONFIG } from '../../data/config'
import { getOrderStatusLabel } from '../../lib/orderStatus'
import { formatConcentrationTag, formatRupiah } from '../../lib/scentPricing'
import type { Order, PerfumeNote } from '../../types'
import BrandSeal from '../BrandSeal'
import { Button } from '../ui'
import './checkout.css'

interface ReceiptModalProps {
  order: Order | null
  notes?: PerfumeNote[]
  onClose: () => void
}

function formatReceiptDate(iso: string): string {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return iso
  return new Date(t).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatReceivedProof(order: Order): string | null {
  if (!order.receivedAt) return null
  const actor =
    order.receivedBy === 'customer' ? 'Dikonfirmasi oleh pelanggan' : 'Ditandai selesai oleh admin'
  return `${actor} · ${formatReceiptDate(order.receivedAt)}`
}

export default function ReceiptModal({ order, notes = [], onClose }: ReceiptModalProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!order) return
    const opener = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const timer = window.setTimeout(() => {
      panelRef.current?.focus({ preventScroll: true })
    }, 10)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // Capture phase stops parent drawers/modals (like AdminDrawer) from closing too.
        event.preventDefault()
        event.stopPropagation()
        onCloseRef.current()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown, true)
      document.body.style.overflow = prevOverflow
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true })
    }
  }, [order])

  if (!order) return null

  const noteColor = (noteId: string) => notes.find((n) => n.id === noteId)?.colorHex ?? '#B8B5AA'
  const bottleCount = order.items.reduce((sum, item) => sum + item.quantity, 0)
  const receivedLabel = formatReceivedProof(order)

  const handlePrint = () => {
    const previousTitle = document.title
    document.title = `Struk-${order.orderId}`
    let restored = false
    const restoreTitle = () => {
      if (restored) return
      restored = true
      document.title = previousTitle
      window.removeEventListener('afterprint', restoreTitle)
    }
    window.addEventListener('afterprint', restoreTitle)
    window.print()
    // Fallback for browsers that don't reliably fire afterprint on PDF cancel.
    window.setTimeout(restoreTitle, 1500)
  }

  return createPortal(
    <div
      className="receipt-print-portal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="receipt-dialog" ref={panelRef} tabIndex={-1}>
        <div className="receipt-dialog-bar receipt-no-print">
          <div className="min-w-0">
            <h2 id={titleId} className="receipt-dialog-title">
              Struk Pembelian
            </h2>
            <p className="receipt-dialog-sub">
              Pilih &ldquo;Simpan sebagai PDF&rdquo; di jendela cetak untuk mengunduh file.
            </p>
          </div>
          <button
            type="button"
            className="fng-modal-close"
            aria-label="Tutup struk"
            onClick={onClose}
          >
            <XIcon size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="receipt-dialog-scroll">
          <article className="receipt-sheet" aria-label={`Struk pesanan ${order.orderId}`}>
            <header className="receipt-masthead">
              <div className="receipt-brand">
                <BrandSeal size={36} showLockup={false} />
                <div>
                  <div className="receipt-brand-name">{CONFIG.brand}</div>
                  <div className="receipt-brand-sub">Bespoke Perfume Atelier</div>
                </div>
              </div>
              <div className="receipt-doc-meta">
                <span className="receipt-doc-label">Struk Pembelian</span>
                <span className="receipt-order-id tabular-nums">{order.orderId}</span>
              </div>
            </header>

            <hr className="receipt-rule-dashed" />

            <section className="receipt-info-grid" aria-label="Informasi pesanan dan penerima">
              <div className="receipt-info-col">
                <h3 className="receipt-section-kicker">Rincian Transaksi</h3>
                <dl className="receipt-meta-list">
                  <div>
                    <dt>Tanggal</dt>
                    <dd className="tabular-nums">{formatReceiptDate(order.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{getOrderStatusLabel(order.status)}</dd>
                  </div>
                  <div>
                    <dt>Pembayaran</dt>
                    <dd>{order.paymentMethod}</dd>
                  </div>
                  <div>
                    <dt>Pengiriman</dt>
                    <dd>{order.shippingOption.courier}</dd>
                  </div>
                </dl>
              </div>

              <div className="receipt-info-col">
                <h3 className="receipt-section-kicker">Penerima</h3>
                <div className="receipt-address">
                  <strong>{order.shippingAddress.recipient}</strong>
                  <span className="tabular-nums">{order.shippingAddress.phone}</span>
                  <span>
                    {order.shippingAddress.address}, {order.shippingAddress.city}
                  </span>
                </div>
              </div>
            </section>

            <hr className="receipt-rule-dashed" />

            <section aria-label="Daftar item">
              <table className="receipt-table">
                <thead>
                  <tr>
                    <th scope="col">Produk &amp; Formula ({bottleCount} botol)</th>
                    <th scope="col" className="is-num">
                      Qty
                    </th>
                    <th scope="col" className="is-num">
                      Harga
                    </th>
                    <th scope="col" className="is-num">
                      Subtotal
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.cartItemId}>
                      <td>
                        <div className="receipt-item-name">{item.name}</div>
                        <div className="receipt-item-meta">
                          {item.sizeMl} ml · {formatConcentrationTag(item.concentration)}
                          {item.type === 'custom'
                            ? ' · Custom Blend'
                            : item.type === 'community'
                              ? ` · Community${item.creatorHandle ? ` (${item.creatorHandle})` : ''}`
                              : ' · Signature'}
                        </div>
                        {item.composition && (
                          <div className="receipt-item-formula">
                            <span className="fng-olfactive-dots" aria-hidden="true">
                              <span
                                className="fng-olfactive-dot"
                                style={{ backgroundColor: noteColor(item.composition.top.noteId) }}
                              />
                              <span
                                className="fng-olfactive-dot"
                                style={{
                                  backgroundColor: noteColor(item.composition.middle.noteId),
                                }}
                              />
                              <span
                                className="fng-olfactive-dot"
                                style={{ backgroundColor: noteColor(item.composition.base.noteId) }}
                              />
                            </span>
                            <span>
                              Top {item.composition.top.pct}% {item.composition.top.name} · Mid{' '}
                              {item.composition.middle.pct}% {item.composition.middle.name} · Base{' '}
                              {item.composition.base.pct}% {item.composition.base.name}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="is-num tabular-nums">{item.quantity}</td>
                      <td className="is-num tabular-nums">{formatRupiah(item.unitPrice)}</td>
                      <td className="is-num tabular-nums">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="receipt-totals-wrap" aria-label="Ringkasan pembayaran">
              <dl className="receipt-totals">
                <div>
                  <dt>Subtotal Produk</dt>
                  <dd className="tabular-nums">{formatRupiah(order.subtotal)}</dd>
                </div>
                <div>
                  <dt>Ongkir ({order.shippingOption.courier})</dt>
                  <dd className="tabular-nums">{formatRupiah(order.shippingCost)}</dd>
                </div>
                {order.promoDiscount > 0 && (
                  <div className="is-deduction">
                    <dt>Promo{order.promoCode ? ` (${order.promoCode})` : ''}</dt>
                    <dd className="tabular-nums">-{formatRupiah(order.promoDiscount)}</dd>
                  </div>
                )}
                {order.creatorCreditUsed > 0 && (
                  <div className="is-deduction">
                    <dt>Creator Credit</dt>
                    <dd className="tabular-nums">-{formatRupiah(order.creatorCreditUsed)}</dd>
                  </div>
                )}
                <div className="is-grand">
                  <dt>Grand Total</dt>
                  <dd className="tabular-nums">{formatRupiah(order.grandTotal)}</dd>
                </div>
              </dl>
            </section>

            {receivedLabel && (
              <div className="receipt-proof-stamp" role="status">
                <CheckCircleIcon size={18} weight="fill" aria-hidden="true" />
                <div>
                  <strong>Bukti Penerimaan Tercatat</strong>
                  <span>{receivedLabel}</span>
                </div>
              </div>
            )}

            {order.status === 'Cancelled' && (
              <div className="receipt-cancel-note" role="status">
                Pesanan ini dibatalkan. Dokumen ini disimpan sebagai arsip transaksi.
              </div>
            )}

            <hr className="receipt-rule-dashed" />

            <footer className="receipt-foot">
              <p className="receipt-foot-tagline">{CONFIG.tagline}</p>
              <p className="receipt-foot-copy">
                Terima kasih telah berbelanja di {CONFIG.brand}. Simpan atau cetak struk ini sebagai
                bukti transaksi resmi.
              </p>
            </footer>
          </article>
        </div>

        <div className="receipt-dialog-actions receipt-no-print">
          <Button type="button" variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <Button type="button" onClick={handlePrint}>
            <PrinterIcon size={16} aria-hidden="true" />
            Cetak / Simpan PDF
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
