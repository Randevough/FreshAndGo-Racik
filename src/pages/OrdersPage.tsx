import { useMemo, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowsClockwiseIcon as ReorderIcon } from '@phosphor-icons/react/dist/csr/ArrowsClockwise'
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { FlaskIcon as Flask } from '@phosphor-icons/react/dist/csr/Flask'
import { PackageIcon } from '@phosphor-icons/react/dist/csr/Package'
import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt'
import { ShareNetworkIcon as ShareIcon } from '@phosphor-icons/react/dist/csr/ShareNetwork'
import { SILK_EASE, SPRING_SILK_PILL } from '../lib/motion'
import { formatConcentrationTag, formatRupiah } from '../lib/scentPricing'
import { useAuth } from '../store/auth'
import { useCart } from '../store/cart'
import { useStoreData } from '../store/storeData'
import {
  ORDER_STATUS_FLOW,
  canCustomerConfirmReceived,
  getOrderStatusLabel,
  getOrderStatusTone,
} from '../lib/orderStatus'
import { Button, EmptyState } from '../components/ui'
import ModalShell from '../components/ModalShell'
import ReceiptModal, { formatReceivedProof } from '../components/checkout/ReceiptModal'
import PublishBlendModal from '../components/scent-lab/PublishBlendModal'
import type { CommunityBlend, Occasion, Order, ScentFamily, UnifiedCartItem } from '../types'
import '../components/checkout/checkout.css'
import '../components/scent-lab/scent-lab.css'
import '../components/community/community.css'

type ProfileTab = 'orders' | 'saved' | 'published'

export default function OrdersPage() {
  const { currentUser, openAuthModal } = useAuth()
  const {
    orders,
    communityBlends,
    visibleBlends,
    notes,
    addCommunityBlend,
    confirmOrderReceived,
  } = useStoreData()
  const { addCartItem } = useCart()
  const [tab, setTab] = useState<ProfileTab>('orders')
  const [toast, setToast] = useState<{
    message: string
    linkTo?: string
    linkLabel?: string
  } | null>(null)
  const [shareItem, setShareItem] = useState<UnifiedCartItem | null>(null)
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null)
  const [confirmOrderId, setConfirmOrderId] = useState<string | null>(null)

  const myOrders = useMemo(
    () =>
      currentUser
        ? orders
            .filter((o) => o.userId === currentUser.id)
            .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        : [],
    [orders, currentUser],
  )

  const myPublishedBlends = useMemo(
    () => (currentUser ? communityBlends.filter((b) => b.creatorId === currentUser.id) : []),
    [communityBlends, currentUser],
  )

  const savedCommunityBlends = useMemo(() => {
    if (!currentUser) return []
    return currentUser.savedFormulaIds
      .map((id) => visibleBlends.find((b) => b.id === id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b))
  }, [currentUser, visibleBlends])

  const savedCustomFormulas = currentUser?.savedFormulas ?? []

  if (!currentUser) {
    return (
      <section className="wrap page-section">
        <EmptyState title="Masuk untuk melihat Akun & Pesanan">
          <p className="mb-6 text-muted">
            Lacak progres racikan Lab, lihat saldo Creator Credit, dan buka formula tersimpanmu.
          </p>
          <Button
            type="button"
            onClick={() => openAuthModal('Masuk untuk membuka halaman Akun & Pesanan.')}
          >
            Login / Switch Demo Account
          </Button>
        </EmptyState>
      </section>
    )
  }

  const noteName = (id: string) => notes.find((n) => n.id === id)?.name ?? id

  const handleReorderItem = (item: UnifiedCartItem) => {
    const { cartItemId: _ignore, ...rest } = item
    addCartItem({ ...rest, quantity: 1 })
    setToast({
      message: `"${item.name}" (${item.sizeMl} ml ${item.concentration}) ditambahkan lagi ke Cart.`,
      linkTo: '/cart',
      linkLabel: 'Lihat Cart',
    })
  }

  const handleConfirmReceived = (order: Order) => {
    confirmOrderReceived(order.orderId)
    setConfirmOrderId(null)
    setToast({
      message: `Pesanan ${order.orderId} dikonfirmasi sudah diterima.`,
    })
  }

  const handleConfirmShareToCommunity = ({
    description,
    occasion,
  }: {
    description: string
    occasion: Occasion
  }) => {
    if (!currentUser || !shareItem?.composition) return
    const comp = shareItem.composition
    const topNote = notes.find((n) => n.id === comp.top.noteId)
    const midNote = notes.find((n) => n.id === comp.middle.noteId)
    const baseNote = notes.find((n) => n.id === comp.base.noteId)
    const ranked: Array<{ pct: number; family: ScentFamily }> = [
      { pct: comp.middle.pct, family: midNote?.family ?? 'Fresh' },
      { pct: comp.base.pct, family: baseNote?.family ?? 'Woody' },
      { pct: comp.top.pct, family: topNote?.family ?? 'Citrus' },
    ].sort((a, b) => b.pct - a.pct)

    const newBlend: CommunityBlend = {
      id: `blend-${Date.now()}`,
      name: shareItem.name.slice(0, 24),
      creatorId: currentUser.id,
      creatorHandle: currentUser.handle,
      description,
      occasion,
      dominantFamily: ranked[0].family,
      composition: {
        top: { noteId: comp.top.noteId, pct: comp.top.pct },
        middle: { noteId: comp.middle.noteId, pct: comp.middle.pct },
        base: { noteId: comp.base.noteId, pct: comp.base.pct },
      },
      recommendedSize: shareItem.sizeMl,
      recommendedConcentration: shareItem.concentration,
      likes: 0,
      likedBy: [],
      purchaseCount: 0,
      isRemix: false,
      remixedFrom: null,
      createdAt: new Date().toISOString(),
    }

    addCommunityBlend(newBlend)
    setShareItem(null)
    setToast({
      message: `"${newBlend.name}" berhasil dibagikan ke Community Vault.`,
      linkTo: '/community?tab=newest',
      linkLabel: 'Lihat Community',
    })
  }

  const totalSavedCount = savedCustomFormulas.length + savedCommunityBlends.length
  const receiptOrder = receiptOrderId
    ? (myOrders.find((o) => o.orderId === receiptOrderId) ?? null)
    : null
  const confirmOrder = confirmOrderId
    ? (myOrders.find((o) => o.orderId === confirmOrderId) ?? null)
    : null

  return (
    <section className="wrap page-section grid gap-6">
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Akun &amp; Pesanan</h1>
          <p>
            {currentUser.name} ({currentUser.handle}) / Role:{' '}
            <strong className="uppercase">{currentUser.role}</strong>
          </p>
        </div>
        <div
          className="px-4 py-3 rounded-xl border bg-surface flex flex-col items-end"
          style={{ borderColor: 'var(--color-line)' }}
        >
          <span className="text-xs text-muted">Saldo Creator Credit</span>
          <strong className="text-2xl">{formatRupiah(currentUser.creatorCredit)}</strong>
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <m.div
            className="scent-lab-toast is-success"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: SILK_EASE }}
          >
            <span>{toast.message}</span>
            <div className="flex items-center gap-3">
              {toast.linkTo && toast.linkLabel && (
                <Link to={toast.linkTo} className="text-link">
                  {toast.linkLabel}
                </Link>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 32, padding: '4px 8px' }}
                onClick={() => setToast(null)}
              >
                Tutup
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <div className="community-tabs fng-pill-rail" role="tablist" aria-label="Menu akun dan pesanan">
        {(
          [
            ['orders', `Riwayat Pesanan (${myOrders.length})`],
            ['saved', `Saved Formulas (${totalSavedCount})`],
            ['published', `Racikan Dipublikasikan (${myPublishedBlends.length})`],
          ] as Array<[ProfileTab, string]>
        ).map(([key, label]) => {
          const isSelected = tab === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className="community-tab"
              onClick={() => setTab(key)}
            >
              {isSelected && (
                <m.span
                  layoutId="fng-orders-tab"
                  className="community-tab-bg"
                  transition={SPRING_SILK_PILL}
                />
              )}
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      {tab === 'orders' && (
        <div className="grid gap-4">
          {myOrders.length === 0 ? (
            <EmptyState title="Belum ada pesanan">
              <p className="mb-6 text-muted">
                Pesanan yang sudah dibayar akan muncul di sini lengkap dengan pelacakan Lab.
              </p>
              <Link to="/scent-lab" className="btn btn-primary">
                Mulai Racik di Scent Lab
              </Link>
            </EmptyState>
          ) : (
            myOrders.map((order) => {
              const currentStepIdx = ORDER_STATUS_FLOW.indexOf(order.status)
              return (
                <article
                  key={order.orderId}
                  className="checkout-card"
                  aria-label={`Pesanan ${order.orderId}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-lg">{order.orderId}</strong>
                        <span className={`fng-status-badge ${getOrderStatusTone(order.status)}`}>
                          <span className="fng-status-dot" aria-hidden="true" />
                          {getOrderStatusLabel(order.status)}
                        </span>
                      </div>
                      <p className="text-xs text-muted mt-1">
                        {new Date(order.createdAt).toLocaleString('id-ID')} / {order.paymentMethod}{' '}
                        / {order.shippingOption.courier}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-muted block">Grand Total</span>
                      <strong className="text-lg">{formatRupiah(order.grandTotal)}</strong>
                    </div>
                  </div>

                  {/* 5-step Lab Tracking Stepper (hidden for cancelled orders) */}
                  {order.status === 'Cancelled' ? (
                    <p className="text-sm text-muted" role="status">
                      Pesanan ini dibatalkan. Hubungi admin jika kamu perlu bantuan.
                    </p>
                  ) : (
                  <div className="order-stepper" aria-label="Progres pesanan Lab">
                    {ORDER_STATUS_FLOW.map((step, idx) => {
                      const cls =
                        idx < currentStepIdx
                          ? 'is-done'
                          : idx === currentStepIdx
                            ? 'is-active'
                            : ''
                      return (
                        <div className={`order-step ${cls}`} key={step}>
                          <div className="order-step-bar" />
                          <span>{getOrderStatusLabel(step)}</span>
                        </div>
                      )
                    })}
                  </div>
                  )}

                  {/* Item breakdown + Reorder */}
                  <div
                    className="grid gap-3 pt-3"
                    style={{ borderTop: '1px solid var(--color-line)' }}
                  >
                    {order.items.map((item) => (
                      <div
                        key={item.cartItemId}
                        className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg"
                        style={{ background: 'var(--color-paper)' }}
                      >
                        <div className="grid gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-sm">
                              {item.name} × {item.quantity}
                            </strong>
                            <span className="text-xs text-muted">
                              {item.sizeMl} ml / {item.concentration}
                            </span>
                            {item.creatorHandle && (
                              <span className="text-xs text-muted">by {item.creatorHandle}</span>
                            )}
                          </div>
                          {item.composition && (
                            <span className="inline-flex items-center gap-2 text-xs text-muted flex-wrap">
                              <span className="fng-olfactive-dots" aria-hidden="true">
                                <span
                                  className="fng-olfactive-dot"
                                  style={{
                                    backgroundColor:
                                      notes.find((n) => n.id === item.composition?.top.noteId)
                                        ?.colorHex ?? '#B8B5AA',
                                  }}
                                />
                                <span
                                  className="fng-olfactive-dot"
                                  style={{
                                    backgroundColor:
                                      notes.find((n) => n.id === item.composition?.middle.noteId)
                                        ?.colorHex ?? '#B8B5AA',
                                  }}
                                />
                                <span
                                  className="fng-olfactive-dot"
                                  style={{
                                    backgroundColor:
                                      notes.find((n) => n.id === item.composition?.base.noteId)
                                        ?.colorHex ?? '#B8B5AA',
                                  }}
                                />
                              </span>
                              <span>
                                {item.composition.top.pct}% {item.composition.top.name},{' '}
                                {item.composition.middle.pct}% {item.composition.middle.name},{' '}
                                {item.composition.base.pct}% {item.composition.base.name}
                              </span>
                            </span>
                          )}
                          <span className="text-xs font-semibold">
                            {formatRupiah(item.unitPrice * item.quantity)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            style={{ minHeight: 38, padding: '6px 12px' }}
                            onClick={() => handleReorderItem(item)}
                          >
                            <ReorderIcon size={14} aria-hidden="true" /> Reorder Formula
                          </Button>
                          {item.type === 'custom' && item.composition && (
                            <Button
                              type="button"
                              variant="ghost"
                              style={{
                                minHeight: 38,
                                padding: '6px 12px',
                                border: '1px solid var(--color-line)',
                              }}
                              onClick={() => setShareItem(item)}
                            >
                              <ShareIcon size={14} aria-hidden="true" /> Bagikan ke Community
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-muted">
                    <span>Subtotal: {formatRupiah(order.subtotal)}</span>
                    <span>Ongkir: {formatRupiah(order.shippingCost)}</span>
                    {order.promoCode && (
                      <span>
                        Promo {order.promoCode}: -{formatRupiah(order.promoDiscount)}
                      </span>
                    )}
                    {order.creatorCreditUsed > 0 && (
                      <span>Creator Credit: -{formatRupiah(order.creatorCreditUsed)}</span>
                    )}
                  </div>

                  <div className="order-card-actions">
                    <div>
                      {(() => {
                        const proof = formatReceivedProof(order)
                        if (!proof) return null
                        return (
                          <span className="order-received-note">
                            <CheckCircleIcon size={16} weight="fill" aria-hidden="true" />
                            {proof}
                          </span>
                        )
                      })()}
                    </div>
                    <div className="order-card-buttons">
                      <Button
                        type="button"
                        variant="secondary"
                        style={{ minHeight: 38, padding: '6px 13px' }}
                        onClick={() => setReceiptOrderId(order.orderId)}
                      >
                        <ReceiptIcon size={15} aria-hidden="true" /> Lihat Struk
                      </Button>
                      {canCustomerConfirmReceived(order.status) && (
                        <Button
                          type="button"
                          style={{ minHeight: 38, padding: '6px 14px' }}
                          onClick={() => setConfirmOrderId(order.orderId)}
                        >
                          <PackageIcon size={15} aria-hidden="true" /> Barang Sudah Diterima
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div className="grid gap-4">
          {totalSavedCount === 0 ? (
            <EmptyState title="Belum ada formula tersimpan">
              <p className="mb-6 text-muted">
                Klik tombol &ldquo;Simpan Formula&rdquo; di Scent Lab untuk menyimpan eksperimen
                aromamu.
              </p>
              <Link to="/scent-lab" className="btn btn-primary">
                Buka Scent Lab
              </Link>
            </EmptyState>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {savedCustomFormulas.map((formula) => (
                <article key={formula.id} className="checkout-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="editorial-eyebrow">Custom Draft</span>
                      <h2 className="mt-1">{formula.name}</h2>
                      <p className="text-xs text-muted">
                        {formula.sizeMl} ml / {formula.concentration}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-muted">
                    {formula.composition.top.pct}% {noteName(formula.composition.top.noteId)},{' '}
                    {formula.composition.middle.pct}% {noteName(formula.composition.middle.noteId)},{' '}
                    {formula.composition.base.pct}% {noteName(formula.composition.base.noteId)}
                  </p>
                  <Link
                    to={`/scent-lab?saved=${formula.id}`}
                    className="btn btn-secondary"
                    style={{ justifySelf: 'start' }}
                  >
                    <Flask size={15} aria-hidden="true" /> Buka di Scent Lab
                  </Link>
                </article>
              ))}

              {savedCommunityBlends.map((blend) => (
                <article key={blend.id} className="checkout-card">
                  <div>
                    <span className="editorial-eyebrow">Community Saved</span>
                    <h2 className="mt-1">{blend.name}</h2>
                    <p className="text-xs text-muted">
                      oleh {blend.creatorHandle} / {blend.recommendedSize} ml{' '}
                      {blend.recommendedConcentration}
                    </p>
                  </div>
                  <p className="text-xs text-muted">
                    {blend.composition.top.pct}% {noteName(blend.composition.top.noteId)},{' '}
                    {blend.composition.middle.pct}% {noteName(blend.composition.middle.noteId)},{' '}
                    {blend.composition.base.pct}% {noteName(blend.composition.base.noteId)}
                  </p>
                  <Link
                    to={`/scent-lab?remix=${blend.id}`}
                    className="btn btn-secondary"
                    style={{ justifySelf: 'start' }}
                  >
                    <Flask size={15} aria-hidden="true" /> Buka di Scent Lab
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'published' && (
        <div className="grid gap-4">
          {myPublishedBlends.length === 0 ? (
            <EmptyState title="Belum ada racikan dipublikasikan">
              <p className="mb-6 text-muted">
                Publikasikan racikanmu di Scent Lab dan dapatkan +Rp 10.000 Creator Credit setiap
                botol yang dibeli pengguna lain.
              </p>
              <Link to="/scent-lab" className="btn btn-primary">
                Racik &amp; Publikasikan
              </Link>
            </EmptyState>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {myPublishedBlends.map((blend) => (
                <article key={blend.id} className="checkout-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="editorial-eyebrow">{blend.occasion}</span>
                      {blend.hidden && <span className="fng-editorial-pill ml-2">Disembunyikan admin</span>}
                      <h2 className="mt-1">{blend.name}</h2>
                      <p className="text-xs text-muted">
                        {blend.recommendedSize} ml / {blend.recommendedConcentration} /{' '}
                        {blend.dominantFamily}
                      </p>
                    </div>
                    <div className="text-right text-xs text-muted">
                      <div>Likes: {blend.likes}</div>
                      <div>Dibeli: {blend.purchaseCount}×</div>
                    </div>
                  </div>
                  <p className="text-sm text-muted">{blend.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <Link to="/community?tab=mine" className="btn btn-secondary">
                      Lihat di Community Vault
                    </Link>
                    <Link to={`/scent-lab?remix=${blend.id}`} className="btn btn-ghost">
                      Remix
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
      {shareItem?.composition && (
        <PublishBlendModal
          open={Boolean(shareItem)}
          onClose={() => setShareItem(null)}
          labelName={shareItem.name}
          composition={{
            top: { noteId: shareItem.composition.top.noteId, pct: shareItem.composition.top.pct },
            middle: {
              noteId: shareItem.composition.middle.noteId,
              pct: shareItem.composition.middle.pct,
            },
            base: {
              noteId: shareItem.composition.base.noteId,
              pct: shareItem.composition.base.pct,
            },
          }}
          sizeMl={shareItem.sizeMl}
          concentration={shareItem.concentration}
          notes={notes}
          remixSource={null}
          onConfirm={handleConfirmShareToCommunity}
        />
      )}

      <ReceiptModal
        order={receiptOrder}
        notes={notes}
        onClose={() => setReceiptOrderId(null)}
      />

      <ModalShell
        open={Boolean(confirmOrder)}
        onClose={() => setConfirmOrderId(null)}
        titleId="confirm-receive-title"
        title="Konfirmasi Barang Diterima"
        subtitle={confirmOrder ? `Pesanan ${confirmOrder.orderId}` : undefined}
        closeLabel="Tutup konfirmasi"
        footer={
          confirmOrder ? (
            <div className="confirm-receive-actions">
              <Button type="button" variant="secondary" onClick={() => setConfirmOrderId(null)}>
                Batal
              </Button>
              <Button type="button" onClick={() => handleConfirmReceived(confirmOrder)}>
                Ya, Sudah Diterima
              </Button>
            </div>
          ) : undefined
        }
      >
        {confirmOrder && (
          <div className="confirm-receive-copy">
            <p style={{ margin: 0 }}>
              Pastikan paket sudah sampai dan diterima dalam kondisi baik. Setelah dikonfirmasi,
              status pesanan berubah menjadi <strong>Selesai</strong> dan tercatat di struk sebagai
              bukti penerimaan.
            </p>
            <div className="confirm-receive-summary">
              <ul className="confirm-receive-items" aria-label="Produk dalam pesanan">
                {confirmOrder.items.map((item) => (
                  <li className="confirm-receive-item" key={item.cartItemId}>
                    <div className="min-w-0">
                      <strong>{item.name}</strong>
                      <span>
                        {item.sizeMl} ml · {formatConcentrationTag(item.concentration)}
                      </span>
                    </div>
                    <span className="confirm-receive-qty tabular-nums">× {item.quantity}</span>
                  </li>
                ))}
              </ul>
              <div className="confirm-receive-meta">
                <strong className="tabular-nums">{formatRupiah(confirmOrder.grandTotal)}</strong>
                <span>
                  {confirmOrder.shippingOption.courier} · {confirmOrder.shippingAddress.recipient}
                </span>
              </div>
            </div>
          </div>
        )}
      </ModalShell>
    </section>
  )
}