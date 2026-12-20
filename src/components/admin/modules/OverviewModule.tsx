import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight'
import { getLivePromos } from '../../../lib/promos'
import { useStoreData } from '../../../store/storeData'
import type { AdminTabId } from '../navConfig'

export default function OverviewModule({ goTo }: { goTo: (tab: AdminTabId) => void }) {
  const { orders, notes, promoCodes } = useStoreData()

  const paidOrders = orders.filter((o) => o.status === 'Paid').length
  const soldOutNotes = notes.filter((n) => !n.archived && !n.inStock).length
  const liveCount = getLivePromos(promoCodes).length
  const visiblePromos = promoCodes.filter((p) => !p.archived).length

  const rows: Array<{ id: AdminTabId; title: string; detail: string }> = [
    {
      id: 'orders',
      title: 'Pesanan baru dibayar',
      detail: paidOrders > 0 ? `${paidOrders} pesanan menunggu diproses` : 'Semua pesanan sudah diproses',
    },
    {
      id: 'catalog-notes',
      title: 'Stok bibit',
      detail: soldOutNotes > 0 ? `${soldOutNotes} bibit ditandai habis` : 'Semua bibit tersedia',
    },
    {
      id: 'promo-codes',
      title: 'Kode promo',
      detail: `${liveCount} aktif dari ${visiblePromos} promo`,
    },
  ]

  return (
    <div className="admin-stack">
      <div className="admin-card">
        {rows.map((row) => (
          <button type="button" className="admin-row admin-jump-row" key={row.id} onClick={() => goTo(row.id)}>
            <span className="min-w-0">
              <strong>{row.title}</strong>
              <span className="admin-row-sub">{row.detail}</span>
            </span>
            <CaretRightIcon size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  )
}
