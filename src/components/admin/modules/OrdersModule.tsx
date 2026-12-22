import { useMemo, useState } from 'react'
import { pickFilter } from '../../../lib/adminQueue'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight'
import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt'
import {
  ORDER_STATUS_OPTIONS,
  getNextOrderStatus,
  getOrderStatusLabel,
  isOrderClosed,
} from '../../../lib/orderStatus'
import { formatConcentrationTag, formatRupiah } from '../../../lib/scentPricing'
import { useStoreData } from '../../../store/storeData'
import type { Order, OrderStatus } from '../../../types'
import ReceiptModal, { formatReceivedProof } from '../../checkout/ReceiptModal'
import { Button } from '../../ui'
import AdminDrawer from '../AdminDrawer'
import { useAdminToast } from '../AdminToast'
import { AdminSearch, AdminToolbar, FilterPills, OrderStatusBadge } from '../AdminUi'

type StatusFilter = 'all' | OrderStatus

function formatDate(iso: string): string {
  const t = Date.parse(iso)
  return Number.isFinite(t)
    ? new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    : iso
}

function OrderDrawer({
  order,
  onClose,
  onOpenReceipt,
}: {
  order: Order
  onClose: () => void
  onOpenReceipt: () => void
}) {
  const { updateOrderStatus, advanceOrderStatus } = useStoreData()
  const { notify } = useAdminToast()
  const next = getNextOrderStatus(order.status)
  const bottleCount = order.items.reduce((s, i) => s + i.quantity, 0)
  const receivedProof = formatReceivedProof(order)

  const change = (status: OrderStatus) => {
    updateOrderStatus(order.orderId, status)
    notify(
      status === 'Cancelled'
        ? `Pesanan ${order.orderId} dibatalkan. Ubah status lagi untuk memulihkan.`
        : `Status ${order.orderId} diubah ke ${getOrderStatusLabel(status)}.`,
    )
  }

  return (
    <AdminDrawer
      title={`Pesanan ${order.orderId}`}
      description={`${formatDate(order.createdAt)} / ${order.paymentMethod}`}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onOpenReceipt}>
            <ReceiptIcon size={15} aria-hidden="true" /> Lihat Struk
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        </>
      }
    >
      <div className="admin-form">
        <div className="admin-form-section">
          <div className="admin-order-head">
            <OrderStatusBadge status={order.status} />
            <strong className="admin-order-total tabular-nums">{formatRupiah(order.grandTotal)}</strong>
          </div>
          <div className="field">
            <label htmlFor="order-status">Ubah status</label>
            <select
              id="order-status"
              className="input"
              value={order.status}
              onChange={(e) => change(e.target.value as OrderStatus)}
            >
              {ORDER_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {getOrderStatusLabel(status)}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={isOrderClosed(order.status)}
            onClick={() => {
              advanceOrderStatus(order.orderId)
              if (next) notify(`Status ${order.orderId} naik ke ${getOrderStatusLabel(next)}.`)
            }}
          >
            Tahap berikutnya <ArrowRightIcon size={14} aria-hidden="true" />
          </Button>
        </div>

        <section className="admin-form-section" aria-label="Penerima">
          <h3 className="admin-section-title">Penerima dan alamat</h3>
          <dl className="admin-dl">
            <div>
              <dt>Penerima</dt>
              <dd>{order.shippingAddress.recipient}</dd>
            </div>
            <div>
              <dt>Telepon</dt>
              <dd className="tabular-nums">{order.shippingAddress.phone}</dd>
            </div>
            <div>
              <dt>Alamat</dt>
              <dd>
                {order.shippingAddress.address}, {order.shippingAddress.city}
              </dd>
            </div>
            <div>
              <dt>Kurir</dt>
              <dd>{order.shippingOption.courier}</dd>
            </div>
            {receivedProof && (
              <div>
                <dt>Penerimaan</dt>
                <dd>{receivedProof}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="admin-form-section" aria-label="Item pesanan">
          <h3 className="admin-section-title">{bottleCount} botol</h3>
          <div className="admin-order-items">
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
        </section>

        <section className="admin-form-section" aria-label="Rincian biaya">
          <h3 className="admin-section-title">Rincian biaya</h3>
          <dl className="admin-dl is-money">
            <div>
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatRupiah(order.subtotal)}</dd>
            </div>
            <div>
              <dt>Promo{order.promoCode ? ` (${order.promoCode})` : ''}</dt>
              <dd className="tabular-nums">
                {order.promoDiscount > 0 ? `-${formatRupiah(order.promoDiscount)}` : 'Tidak ada'}
              </dd>
            </div>
            {order.creatorCreditUsed > 0 && (
              <div>
                <dt>Creator Credit</dt>
                <dd className="tabular-nums">-{formatRupiah(order.creatorCreditUsed)}</dd>
              </div>
            )}
            <div>
              <dt>Ongkir</dt>
              <dd className="tabular-nums">{formatRupiah(order.shippingCost)}</dd>
            </div>
            <div className="is-total">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatRupiah(order.grandTotal)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </AdminDrawer>
  )
}

export default function OrdersModule({ initialFilter }: { initialFilter?: string }) {
  const { orders, notes } = useStoreData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<StatusFilter>(() =>
    pickFilter<StatusFilter>(initialFilter, ['all', ...ORDER_STATUS_OPTIONS], 'all'),
  )
  const [openId, setOpenId] = useState<string | null>(null)
  const [receiptOpen, setReceiptOpen] = useState(false)

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length }
    for (const o of orders) map[o.status] = (map[o.status] ?? 0) + 1
    return map
  }, [orders])

  const pills = useMemo(
    () => [
      { key: 'all' as StatusFilter, label: `Semua ${counts.all ?? 0}` },
      ...ORDER_STATUS_OPTIONS.map((s) => ({
        key: s as StatusFilter,
        label: `${getOrderStatusLabel(s)} ${counts[s] ?? 0}`,
      })),
    ],
    [counts],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('id')
    return orders.filter((o) => {
      if (filter !== 'all' && o.status !== filter) return false
      if (!q) return true
      return (
        o.orderId.toLocaleLowerCase('id').includes(q) ||
        o.shippingAddress.recipient.toLocaleLowerCase('id').includes(q)
      )
    })
  }, [orders, filter, query])

  const open = openId ? (orders.find((o) => o.orderId === openId) ?? null) : null

  return (
    <div className="admin-stack">
      <AdminToolbar>
        <AdminSearch
          value={query}
          onChange={setQuery}
          label="Cari pesanan"
          placeholder="Cari ID pesanan atau nama penerima"
        />
      </AdminToolbar>
      <FilterPills options={pills} value={filter} onChange={setFilter} label="Filter status pesanan" />

      <p className="admin-list-meta tabular-nums">
        {filtered.length} dari {orders.length} pesanan
      </p>

      <div className="admin-card">
        {filtered.length === 0 ? (
          <p className="admin-empty">
            {orders.length === 0 ? 'Belum ada pesanan masuk.' : 'Tidak ada pesanan yang cocok.'}
          </p>
        ) : (
          filtered.map((order) => {
            const bottleCount = order.items.reduce((s, i) => s + i.quantity, 0)
            const cancelled = order.status === 'Cancelled'
            return (
              <button
                type="button"
                key={order.orderId}
                className={`admin-row admin-jump-row admin-order-row${cancelled ? ' is-cancelled' : ''}`}
                aria-label={`Buka pesanan ${order.orderId}`}
                onClick={() => setOpenId(order.orderId)}
              >
                <span className="min-w-0">
                  <span className="admin-row-title">
                    <strong className="tabular-nums">{order.orderId}</strong>
                    <OrderStatusBadge status={order.status} />
                  </span>
                  <span className="admin-row-sub">
                    {order.shippingAddress.recipient} ({order.shippingAddress.city}) / {bottleCount} botol /{' '}
                    {formatDate(order.createdAt)}
                  </span>
                </span>
                <span className="admin-order-row-end">
                  <strong className="admin-order-total tabular-nums">{formatRupiah(order.grandTotal)}</strong>
                  <CaretRightIcon size={16} aria-hidden="true" />
                </span>
              </button>
            )
          })
        )}
      </div>

      {open && (
        <OrderDrawer
          key={open.orderId}
          order={open}
          onClose={() => {
            setReceiptOpen(false)
            setOpenId(null)
          }}
          onOpenReceipt={() => setReceiptOpen(true)}
        />
      )}

      <ReceiptModal
        order={receiptOpen ? open : null}
        notes={notes}
        onClose={() => setReceiptOpen(false)}
      />
    </div>
  )
}
