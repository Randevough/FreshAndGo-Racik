import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../store/auth'
import { useStoreData } from '../../store/storeData'
import { formatRupiah } from '../../lib/scentPricing'
import { AdminNavMobile, AdminNavRail, type AdminCounts } from './AdminNav'
import {
  ADMIN_PANEL_ID,
  parseAdminTab,
  tabDomId,
  type AdminTabId,
} from './navConfig'
import OverviewModule from './modules/OverviewModule'
import OrdersModule from './modules/OrdersModule'
import NotesModule from './modules/NotesModule'
import PromosModule from './modules/PromosModule'
import SystemModule from './modules/SystemModule'
import ProductsModule from './modules/ProductsModule'
import ShippingModule from './modules/ShippingModule'
import StorefrontModule from './modules/StorefrontModule'
import CommunityModule from './modules/CommunityModule'

const DESKTOP_QUERY = '(min-width: 960px)'

function useIsDesktop(): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(DESKTOP_QUERY).matches)
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY)
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return matches
}

const MODULE_HEAD: Record<AdminTabId, { title: string; desc: string }> = {
  overview: { title: 'Ringkasan', desc: 'Gambaran cepat toko dan pekerjaan yang menunggu.' },
  orders: { title: 'Pesanan', desc: 'Pantau dan ubah status pesanan Lab.' },
  'catalog-products': { title: 'Parfum', desc: 'Kelola parfum Signature, ukuran, harga, stok, dan gambar.' },
  'catalog-notes': { title: 'Bibit', desc: 'Kelola bibit Scentpedia, harga per ml, stok, dan harga dasar botol.' },
  'promo-codes': {
    title: 'Kode Promo',
    desc: 'Promo yang tampil di Beranda, banner, Cart, dan Checkout.',
  },
  'promo-banner': { title: 'Banner & Teks', desc: 'Banner atas, teks Penawaran Atelier, dan bar Gratis Ongkir.' },
  'promo-shipping': { title: 'Pengiriman', desc: 'Kurir, estimasi, dan ongkir yang tampil di Checkout.' },
  community: { title: 'Komunitas', desc: 'Moderasi resep racikan yang dibagikan pelanggan.' },
  system: { title: 'Sistem', desc: 'Pengaturan data demo.' },
}

export default function AdminShell() {
  const { currentUser } = useAuth()
  const { orders, notes, communityBlends, promoCodes, products, shippingOptions } = useStoreData()
  const [params, setParams] = useSearchParams()
  const isDesktop = useIsDesktop()
  const tab = parseAdminTab(params.get('tab'))

  const initialFilter = params.get('filter') ?? undefined
  const goTo = useCallback(
    (id: AdminTabId, filter?: string) =>
      setParams(id === 'overview' ? {} : filter ? { tab: id, filter } : { tab: id }, { replace: true }),
    [setParams],
  )

  const revenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.grandTotal, 0)
  const activeNotes = notes.filter((n) => !n.archived)
  const inStockNotes = activeNotes.filter((n) => n.inStock).length

  const counts: AdminCounts = {
    orders: orders.length,
    'catalog-products': products.filter((p) => !p.archived).length,
    'catalog-notes': notes.filter((n) => !n.archived).length,
    'promo-codes': promoCodes.filter((p) => !p.archived).length,
    'promo-shipping': shippingOptions.filter((s) => !s.archived).length,
    community: communityBlends.length,
  }

  const head = MODULE_HEAD[tab]
  const isOverview = tab === 'overview'

  return (
    <section className="admin-page admin-shell" aria-label="Admin">
      <div className="admin-layout">
        {isDesktop ? (
          <aside className="admin-rail">
            <div className="admin-rail-head">
              <h1>Admin</h1>
              <p>{currentUser?.handle ?? 'Fresh & Go Atelier'}</p>
            </div>
            <AdminNavRail tab={tab} counts={counts} onSelect={goTo} />
          </aside>
        ) : (
          <header className="admin-mhead">
            <h1>Admin</h1>
            <p>{currentUser?.handle ?? 'Fresh & Go Atelier'}</p>
          </header>
        )}

        <div className="admin-main">
          {!isDesktop && <AdminNavMobile tab={tab} counts={counts} onSelect={goTo} />}

          <div className={`admin-kpi-grid${isOverview ? '' : ' is-compact'}`}>
            <div className="admin-kpi-card">
              <p className="admin-kpi-label">Pesanan</p>
              <strong className="admin-kpi-value">{orders.length}</strong>
            </div>
            <div className="admin-kpi-card">
              <p className="admin-kpi-label">Pendapatan</p>
              <strong className="admin-kpi-value">{formatRupiah(revenue)}</strong>
            </div>
            <div className="admin-kpi-card">
              <p className="admin-kpi-label">Resep komunitas</p>
              <strong className="admin-kpi-value">{communityBlends.length}</strong>
            </div>
            <div className="admin-kpi-card">
              <p className="admin-kpi-label">Bibit tersedia</p>
              <strong className="admin-kpi-value">
                {inStockNotes}/{activeNotes.length}
              </strong>
            </div>
          </div>

          <div
            id={ADMIN_PANEL_ID}
            role="tabpanel"
            aria-labelledby={tabDomId(tab)}
            tabIndex={-1}
            className="admin-panel"
          >
            <div className="admin-module-head">
              <h2>{head.title}</h2>
              <p>{head.desc}</p>
            </div>

            {tab === 'overview' && <OverviewModule goTo={goTo} />}
            {tab === 'orders' && <OrdersModule initialFilter={initialFilter} />}
            {tab === 'catalog-products' && <ProductsModule initialFilter={initialFilter} />}
            {tab === 'catalog-notes' && <NotesModule initialFilter={initialFilter} />}
            {tab === 'promo-codes' && <PromosModule initialFilter={initialFilter} />}
            {tab === 'promo-banner' && <StorefrontModule goTo={goTo} />}
            {tab === 'promo-shipping' && <ShippingModule initialFilter={initialFilter} />}
            {tab === 'community' && <CommunityModule initialFilter={initialFilter} />}
            {tab === 'system' && <SystemModule />}
          </div>
        </div>
      </div>
    </section>
  )
}
