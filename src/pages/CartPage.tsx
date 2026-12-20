import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon as ArrowLeft } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { ArrowRightIcon as ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { TrashIcon as Trash2 } from '@phosphor-icons/react/dist/csr/Trash'
import { Button, EmptyState, QuantityControl } from '../components/ui'
import { useCart } from '../store/cart'
import { useStoreData } from '../store/storeData'
import { getLivePromos } from '../lib/promos'
import { validatePromoCode } from '../lib/checkout'
import { useAuth } from '../store/auth'
import { formatMl } from '../lib/pricing'
import { formatRupiah } from '../lib/scentPricing'
import FreeShippingBar from '../components/cart/FreeShippingBar'
import '../components/cart/cart.css'

const TYPE_LABELS = {
  signature: 'Signature',
  custom: 'Custom Blend',
  community: 'Community Blend',
} as const

export default function CartPage() {
  const {
    items,
    subtotal,
    storageError,
    syncNotice,
    dismissSyncNotice,
    appliedPromoCode,
    clearPromoCode,
    updateQuantity,
    removeItem,
  } = useCart()
  const { currentUser, openAuthModal } = useAuth()
  const { promoCodes } = useStoreData()
  const navigate = useNavigate()
  const liveCodes = useMemo(
    () => getLivePromos(promoCodes).slice(0, 3).map((p) => p.code),
    [promoCodes],
  )
  const promoCheck = useMemo(
    () => (appliedPromoCode ? validatePromoCode(appliedPromoCode, promoCodes, items, 0) : null),
    [appliedPromoCode, promoCodes, items],
  )

  const handleCheckout = () => {
    if (!currentUser) {
      openAuthModal('Masuk terlebih dahulu untuk melanjutkan ke Checkout.', () => {
        navigate('/checkout')
      })
      return
    }
    navigate('/checkout')
  }

  return (
    <section className="wrap page-section">
      <div className="cart-heading">
        <h1>Unified Cart</h1>
        <p>
          Gabungkan parfum Signature, racikan Custom Scent Lab, dan Community Blend dalam satu
          pesanan.
        </p>
      </div>

      {storageError && (
        <p className="cart-notice" role="status">
          Browser tidak bisa menyimpan cart ke localStorage.
        </p>
      )}

      {syncNotice && (
        <p className="cart-notice" role="status">
          {syncNotice}{' '}
          <button type="button" className="text-link" onClick={dismissSyncNotice}>
            Tutup
          </button>
        </p>
      )}

      {!items.length ? (
        <EmptyState title="Cart kamu masih kosong">
          <p className="mb-6">
            Mulai dari koleksi Signature, Community Vault, atau racik parfummu sendiri di Scent Lab.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link className="btn btn-primary" to="/katalog">
              Lihat Signature Collection
            </Link>
            <Link className="btn btn-secondary" to="/scent-lab">
              Buka Scent Lab
            </Link>
            <Link className="btn btn-secondary" to="/community">
              Jelajahi Community
            </Link>
          </div>
        </EmptyState>
      ) : (
        <>
          <FreeShippingBar subtotal={subtotal} />
          <div className="cart-layout">
          <div className="cart-list">
            {items.map((item) => (
              <article className="cart-row" key={item.cartItemId}>
                <div
                  className="cart-row-image rounded-lg flex items-center justify-center text-xs font-semibold"
                  style={{
                    background: item.colors?.[0]
                      ? `color-mix(in srgb, ${item.colors[0]} 22%, #f1f0e9)`
                      : 'var(--color-surface-muted)',
                  }}
                >
                  {formatMl(item.sizeMl)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="fng-editorial-pill">{TYPE_LABELS[item.type]}</span>
                    {item.creatorHandle && (
                      <span className="text-xs text-muted">by {item.creatorHandle}</span>
                    )}
                  </div>
                  <h2>
                    {item.slug ? <Link to={`/produk/${item.slug}`}>{item.name}</Link> : item.name}
                  </h2>
                  <p className="cart-row-meta">
                    {formatMl(item.sizeMl)} / {item.concentration} / {formatRupiah(item.unitPrice)} /
                    botol
                  </p>
                  {item.labelSubtitle && (
                    <p className="text-xs text-muted mb-2">
                      Label: &ldquo;{item.labelSubtitle}&rdquo;
                    </p>
                  )}
                  {item.composition && (
                    <p className="text-xs text-muted mb-2">
                      {item.composition.top.pct}% {item.composition.top.name},{' '}
                      {item.composition.middle.pct}% {item.composition.middle.name},{' '}
                      {item.composition.base.pct}% {item.composition.base.name}
                    </p>
                  )}
                  <div className="cart-row-controls">
                    <QuantityControl
                      value={item.quantity}
                      label={`Jumlah ${item.name}`}
                      onChange={(qty) => updateQuantity(item.cartItemId, qty)}
                    />
                    <button
                      type="button"
                      className="cart-remove"
                      onClick={() => removeItem(item.cartItemId)}
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 aria-hidden="true" size={15} /> Hapus
                    </button>
                  </div>
                  <p className="cart-row-price">{formatRupiah(item.unitPrice * item.quantity)}</p>
                </div>
              </article>
            ))}
            <Link className="text-link cart-back" to="/katalog">
              <ArrowLeft aria-hidden="true" size={16} /> Lanjut belanja
            </Link>
          </div>

          <aside className="cart-summary" aria-label="Ringkasan belanja">
            <h2>Ringkasan Cart</h2>
            <dl className="cart-totals" aria-live="polite">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatRupiah(subtotal)}</dd>
              </div>
              {appliedPromoCode && (
                <div>
                  <dt>Promo Terpasang</dt>
                  <dd className="inline-flex items-center gap-2">
                    <span className="fng-tag-sharp">{appliedPromoCode}</span>
                    <button
                      type="button"
                      className="text-xs text-muted underline"
                      onClick={clearPromoCode}
                    >
                      Hapus
                    </button>
                  </dd>
                </div>
              )}
            </dl>
            <p className="cart-fineprint mb-4">
              {appliedPromoCode
                ? promoCheck?.error ?? `Kode ${appliedPromoCode} otomatis diterapkan di halaman Checkout.`
                : liveCodes.length > 0
                  ? `Kode promo (${liveCodes.join(', ')}) & Creator Credit bisa dipakai di halaman Checkout.`
                  : 'Creator Credit bisa dipakai di halaman Checkout.'}
            </p>
            <Button onClick={handleCheckout} className="w-full">
              Lanjut ke Checkout <ArrowRight size={17} aria-hidden="true" />
            </Button>
          </aside>
        </div>
        </>
      )}
    </section>
  )
}