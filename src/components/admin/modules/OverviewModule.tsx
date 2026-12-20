import { useMemo } from 'react'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check'
import { buildActionQueue } from '../../../lib/adminQueue'
import { useStoreData } from '../../../store/storeData'
import type { AdminTabId } from '../navConfig'

const ACTION_LABEL: Record<string, string> = {
  orders: 'Buka Pesanan',
  'catalog-products': 'Buka Parfum',
  'catalog-notes': 'Buka Bibit',
  'promo-codes': 'Buka Kode Promo',
  'promo-shipping': 'Buka Pengiriman',
  community: 'Buka Komunitas',
}

export default function OverviewModule({
  goTo,
}: {
  goTo: (tab: AdminTabId, filter?: string) => void
}) {
  const { orders, notes, promoCodes, communityBlends, products, shippingOptions } = useStoreData()

  const queue = useMemo(
    () => buildActionQueue({ orders, notes, promoCodes, communityBlends, products, shippingOptions }),
    [orders, notes, promoCodes, communityBlends, products, shippingOptions],
  )

  return (
    <section className="admin-stack" aria-labelledby="queue-title">
      <div className="admin-queue-head">
        <h3 id="queue-title" className="admin-section-title">
          Perlu tindakan
        </h3>
        <span className="admin-list-meta tabular-nums">
          {queue.length > 0 ? `${queue.length} hal menunggu` : 'Tidak ada antrean'}
        </span>
      </div>

      {queue.length === 0 ? (
        <div className="admin-card admin-queue-empty">
          <CheckIcon size={18} weight="bold" aria-hidden="true" />
          <p>Semua beres. Tidak ada pesanan, stok, promo, atau resep yang menunggu tindakan.</p>
        </div>
      ) : (
        <div className="admin-card">
          {queue.map((item) => (
            <button
              type="button"
              className="admin-row admin-jump-row admin-queue-row"
              key={item.id}
              aria-label={`${item.title}: ${item.detail} ${ACTION_LABEL[item.tab]}`}
              onClick={() => goTo(item.tab, item.filter)}
            >
              <span className="admin-queue-count tabular-nums" aria-hidden="true">
                {item.count}
              </span>
              <span className="min-w-0 admin-queue-copy">
                <span className="admin-row-title">
                  <strong>{item.title}</strong>
                  {item.urgent && <span className="fng-editorial-pill">Prioritas</span>}
                </span>
                <span className="admin-row-sub">{item.detail}</span>
              </span>
              <span className="admin-queue-cta">
                <span>{ACTION_LABEL[item.tab]}</span>
                <ArrowRightIcon size={15} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
