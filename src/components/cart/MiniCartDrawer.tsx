import { useEffect } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRightIcon as ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { BagIcon as ShoppingBag } from '@phosphor-icons/react/dist/csr/Bag'
import { CheckIcon as Check } from '@phosphor-icons/react/dist/csr/Check'
import { TrashIcon as Trash } from '@phosphor-icons/react/dist/csr/Trash'
import { XIcon as X } from '@phosphor-icons/react/dist/csr/X'
import { useAuth } from '../../store/auth'
import { useCart } from '../../store/cart'
import { formatMl } from '../../lib/pricing'
import { formatConcentrationTag, formatRupiah } from '../../lib/scentPricing'
import { MODAL_BACKDROP_TRANSITION, SILK_EASE } from '../../lib/motion'
import FreeShippingBar from './FreeShippingBar'
import './mini-cart-drawer.css'

export default function MiniCartDrawer() {
  const {
    items,
    count,
    subtotal,
    appliedPromoCode,
    drawerOpen,
    updateQuantity,
    removeItem,
    closeDrawer,
  } = useCart()
  const { currentUser, openAuthModal } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen, closeDrawer])

  const handleCheckout = () => {
    closeDrawer()
    if (!currentUser) {
      openAuthModal('Masuk terlebih dahulu untuk melanjutkan ke Checkout.', () => {
        navigate('/checkout')
      })
      return
    }
    navigate('/checkout')
  }

  return (
    <AnimatePresence>
      {drawerOpen && (
        <m.div
          className="mini-cart-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDrawer()
          }}
        >
          <m.aside
            className="mini-cart-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Mini Cart Drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: SILK_EASE }}
          >
            <div className="mini-cart-head">
              <div className="mini-cart-title">
                <ShoppingBag size={18} aria-hidden="true" />
                <h2>Keranjang ({count})</h2>
              </div>
              <button
                type="button"
                className="fng-modal-close"
                aria-label="Tutup Mini Cart"
                onClick={closeDrawer}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {items.length > 0 && <FreeShippingBar subtotal={subtotal} compact />}

            {appliedPromoCode && (
              <div className="mini-cart-promo-bar">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Check size={13} weight="bold" aria-hidden="true" />
                  Promo {appliedPromoCode} aktif
                </span>
                <span className="text-muted">Otomatis di Checkout</span>
              </div>
            )}

            <div className="mini-cart-body">
              {items.length === 0 ? (
                <p className="text-sm text-muted py-8 text-center">
                  Keranjang masih kosong. Pilih parfum Signature atau racik di Scent Lab.
                </p>
              ) : (
                items.map((item) => (
                  <div className="mini-cart-item" key={item.cartItemId}>
                    <div
                      className="mini-cart-thumb"
                      style={{
                        background: item.colors?.[0]
                          ? `color-mix(in srgb, ${item.colors[0]} 22%, #f1f0e9)`
                          : 'var(--color-surface-muted)',
                      }}
                    >
                      {formatMl(item.sizeMl)}
                    </div>
                    <div className="mini-cart-item-info">
                      <div className="mini-cart-item-top">
                        <strong>{item.name}</strong>
                        <span className="mini-cart-item-price">
                          {formatRupiah(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                      <p className="mini-cart-item-meta">
                        {formatMl(item.sizeMl)} / {formatConcentrationTag(item.concentration)}
                      </p>
                      <div className="mini-cart-item-controls">
                        <div className="mini-cart-qty" aria-label={`Jumlah ${item.name}`}>
                          <button
                            type="button"
                            aria-label={`Kurangi jumlah ${item.name}`}
                            disabled={item.quantity <= 1}
                            onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                          >
                            -
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Tambah jumlah ${item.name}`}
                            disabled={item.quantity >= 99}
                            onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className="mini-cart-remove"
                          aria-label={`Hapus ${item.name}`}
                          onClick={() => removeItem(item.cartItemId)}
                        >
                          <Trash size={13} aria-hidden="true" /> Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="mini-cart-foot">
                <div className="mini-cart-subtotal">
                  <span>Subtotal</span>
                  <strong>{formatRupiah(subtotal)}</strong>
                </div>
                <div className="mini-cart-actions">
                  <button
                    type="button"
                    className="btn btn-primary w-full"
                    onClick={handleCheckout}
                  >
                    Checkout Sekarang
                    <ArrowRight className="arrow-motion arrow-right" size={16} aria-hidden="true" />
                  </button>
                  <Link
                    to="/cart"
                    className="btn btn-secondary mini-cart-secondary-btn w-full"
                    onClick={closeDrawer}
                  >
                    Lihat Unified Cart
                  </Link>
                </div>
              </div>
            )}
          </m.aside>
        </m.div>
      )}
    </AnimatePresence>
  )
}
