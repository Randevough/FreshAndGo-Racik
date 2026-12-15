import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircleIcon as CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { TagIcon as Tag } from '@phosphor-icons/react/dist/csr/Tag'
import { PRICING_CONFIG, SHIPPING_OPTIONS } from '../data/seed'
import { calculateCheckoutTotals, calculateCreatorRewards } from '../lib/checkout'
import { formatRupiah } from '../lib/scentPricing'
import { useAuth } from '../store/auth'
import { useCart } from '../store/cart'
import { useStoreData } from '../store/storeData'
import { Button, EmptyState, Field } from '../components/ui'
import FakePaymentModal from '../components/checkout/FakePaymentModal'
import type { Order, PaymentMethod } from '../types'
import '../components/checkout/checkout.css'
import '../components/community/community.css'

export default function CheckoutPage() {
  const { items, clearCart } = useCart()
  const { currentUser, users, openAuthModal, adjustUserCredit } = useAuth()
  const { promoCodes, addOrder, incrementBlendPurchases } = useStoreData()
  const navigate = useNavigate()

  const [recipient, setRecipient] = useState(currentUser?.name ?? 'Rafi Fernanda')
  const [phone, setPhone] = useState('0812-3456-7890')
  const [address, setAddress] = useState('Jl. Kemang Raya No. 18, Jakarta Selatan')
  const [city, setCity] = useState('Jakarta Selatan')
  const [shippingId, setShippingId] = useState(SHIPPING_OPTIONS[0].id)

  const [promoInput, setPromoInput] = useState('')
  const [appliedPromoCode, setAppliedPromoCode] = useState('')
  const [showPromoList, setShowPromoList] = useState(false)
  const [useCreatorCredit, setUseCreatorCredit] = useState(false)
  const [payModalOpen, setPayModalOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [completedInfo, setCompletedInfo] = useState<{
    orderId: string
    rewardedHandles: string[]
  } | null>(null)

  const selectedShipping =
    SHIPPING_OPTIONS.find((s) => s.id === shippingId) ?? SHIPPING_OPTIONS[0]

  const totals = useMemo(
    () =>
      calculateCheckoutTotals({
        items,
        shippingCost: selectedShipping.cost,
        promoCode: appliedPromoCode,
        promoCodes,
        useCreatorCredit,
        userCredit: currentUser?.creatorCredit ?? 0,
      }),
    [items, selectedShipping.cost, appliedPromoCode, promoCodes, useCreatorCredit, currentUser],
  )

  const activePromos = useMemo(() => promoCodes.filter((p) => p.active), [promoCodes])

  if (!currentUser) {
    return (
      <section className="wrap page-section">
        <EmptyState title="Login diperlukan untuk Checkout">
          <p className="mb-6 text-muted">
            Masuk dengan akun demo 1-klik atau daftar akun baru agar pesanan &amp; Creator Credit
            tersimpan ke akunmu.
          </p>
          <Button
            type="button"
            onClick={() => openAuthModal('Masuk untuk melanjutkan proses Checkout.')}
          >
            Login / Switch Demo Account
          </Button>
        </EmptyState>
      </section>
    )
  }

  if (completedInfo) {
    return (
      <section className="wrap page-section">
        <EmptyState title="Pembayaran Berhasil!">
          <div className="grid gap-3 justify-items-center mb-6">
            <CheckCircle size={44} weight="fill" style={{ color: 'var(--color-success)' }} />
            <p className="text-muted">
              Pesanan <strong>{completedInfo.orderId}</strong> sudah diterima dan masuk antrean Lab
              Fresh &amp; Go Perfume.
            </p>
            {completedInfo.rewardedHandles.length > 0 && (
              <p
                className="text-sm px-3 py-2 rounded-lg"
                style={{ background: 'var(--color-accent-soft)' }}
              >
                Creator Reward +Rp 10.000/botol otomatis dikirim ke{' '}
                <strong>{completedInfo.rewardedHandles.join(', ')}</strong>!
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button type="button" onClick={() => navigate('/orders')}>
              Lacak Pesanan (/orders)
            </Button>
            <Link to="/community" className="btn btn-secondary">
              Kembali ke Community Vault
            </Link>
          </div>
        </EmptyState>
      </section>
    )
  }

  if (!items.length) {
    return (
      <section className="wrap page-section">
        <EmptyState title="Cart kamu masih kosong">
          <p className="mb-6 text-muted">
            Tambahkan parfum Signature, Custom Blend, atau Community Blend terlebih dahulu.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/scent-lab" className="btn btn-primary">
              Buka Scent Lab
            </Link>
            <Link to="/community" className="btn btn-secondary">
              Lihat Community Vault
            </Link>
          </div>
        </EmptyState>
      </section>
    )
  }

  const handleApplyPromo = (codeToApply?: string) => {
    const code = (codeToApply ?? promoInput).trim().toUpperCase()
    setPromoInput(code)
    setAppliedPromoCode(code)
  }

  const handleOpenPayment = () => {
    if (!recipient.trim() || !phone.trim() || !address.trim() || !city.trim()) {
      setFormError('Lengkapi seluruh data alamat pengiriman terlebih dahulu.')
      return
    }
    setFormError(null)
    setPayModalOpen(true)
  }

  const handlePaymentSuccess = (paymentMethod: PaymentMethod) => {
    const orderId = `FNG-${Date.now().toString().slice(-6)}`
    const order: Order = {
      orderId,
      userId: currentUser.id,
      createdAt: new Date().toISOString(),
      status: 'Paid',
      paymentMethod,
      shippingOption: {
        id: selectedShipping.id,
        courier: selectedShipping.courier,
        cost: selectedShipping.cost,
      },
      shippingAddress: {
        recipient: recipient.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
      },
      items: items.map((item) => ({ ...item })),
      subtotal: totals.subtotal,
      promoCode: totals.appliedPromo ? totals.appliedPromo.code : null,
      promoDiscount: totals.promoDiscount + totals.shippingDiscount,
      creatorCreditUsed: totals.creatorCreditUsed,
      shippingCost: totals.effectiveShippingCost,
      grandTotal: totals.grandTotal,
    }

    addOrder(order)

    if (totals.creatorCreditUsed > 0) {
      adjustUserCredit(currentUser.id, -totals.creatorCreditUsed)
    }

    const rewards = calculateCreatorRewards(items, currentUser.id)
    const rewardedHandles: string[] = []
    for (const [creatorId, rewardAmount] of Object.entries(rewards)) {
      adjustUserCredit(creatorId, rewardAmount)
      const creator = users.find((u) => u.id === creatorId)
      if (creator) rewardedHandles.push(creator.handle)
    }

    const purchaseCounts: Record<string, number> = {}
    for (const item of items) {
      if (item.type === 'community' && item.blendId) {
        purchaseCounts[item.blendId] = (purchaseCounts[item.blendId] ?? 0) + item.quantity
      }
    }
    if (Object.keys(purchaseCounts).length > 0) {
      incrementBlendPurchases(purchaseCounts)
    }

    clearCart()
    setPayModalOpen(false)
    setCompletedInfo({ orderId, rewardedHandles })
  }

  return (
    <section className="wrap page-section checkout-page">
      <div>
        <h1>Checkout</h1>
        <p className="text-muted mt-1">
          Lengkapi pengiriman, terapkan kode promo atau Creator Credit, lalu selesaikan pembayaran
          simulasi.
        </p>
      </div>

      <div className="checkout-grid">
        <div className="checkout-stack">
          <div className="checkout-card">
            <h2>1. Alamat Pengiriman</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field
                id="ship-recipient"
                label="Nama Penerima"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                required
              />
              <Field
                id="ship-phone"
                label="Nomor WhatsApp / HP"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <Field
              id="ship-address"
              label="Alamat Lengkap"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
            <Field
              id="ship-city"
              label="Kota / Kecamatan"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
            {formError && (
              <p className="text-sm text-danger" role="alert">
                {formError}
              </p>
            )}
          </div>

          <div className="checkout-card">
            <h2>2. Pilih Kurir Pengiriman</h2>
            <div className="shipping-list" role="group" aria-label="Pilihan kurir">
              {SHIPPING_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="shipping-option"
                  aria-pressed={shippingId === opt.id}
                  onClick={() => setShippingId(opt.id)}
                >
                  <div>
                    <strong>{opt.courier}</strong>
                    <small>Estimasi {opt.eta}</small>
                  </div>
                  <strong>{formatRupiah(opt.cost)}</strong>
                </button>
              ))}
            </div>
          </div>

          <div className="checkout-card">
            <h2>3. Kode Promo &amp; Creator Credit</h2>

            <div className="grid gap-2">
              <label htmlFor="promo-code-input" className="text-sm font-semibold">
                Kode Promo
              </label>
              <div className="promo-input-row">
                <input
                  id="promo-code-input"
                  className="input"
                  placeholder="Masukkan kode (mis. FRESH15, LABDAY25)"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                />
                <Button type="button" variant="secondary" onClick={() => handleApplyPromo()}>
                  Terapkan
                </Button>
              </div>
              {totals.promoError && (
                <p className="text-xs text-danger" role="alert">
                  {totals.promoError}
                </p>
              )}
              {totals.appliedPromo && (
                <p className="text-xs" style={{ color: 'var(--color-success)' }}>
                  Kode <strong>{totals.appliedPromo.code}</strong> aktif:{' '}
                  {totals.appliedPromo.description}
                </p>
              )}

              <div>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => setShowPromoList((v) => !v)}
                >
                  <Tag size={14} aria-hidden="true" />
                  {showPromoList ? 'Sembunyikan Promo Tersedia' : 'Lihat Promo Tersedia'}
                </button>
              </div>

              {showPromoList && (
                <div className="promo-helper-list">
                  {activePromos.map((p) => (
                    <button
                      key={p.code}
                      type="button"
                      className="promo-pill-card"
                      onClick={() => handleApplyPromo(p.code)}
                    >
                      <div>
                        <strong>{p.code}</strong>
                        <span className="text-muted">{p.description}</span>
                      </div>
                      <span className="font-semibold">Pakai</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="credit-box">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Saldo Creator Credit ({currentUser.handle})</span>
                <strong>{formatRupiah(currentUser.creatorCredit)}</strong>
              </div>
              <label className="credit-toggle-row">
                <span>Gunakan Creator Credit</span>
                <input
                  type="checkbox"
                  checked={useCreatorCredit && totals.creditEligible}
                  disabled={!totals.creditEligible}
                  onChange={(e) => setUseCreatorCredit(e.target.checked)}
                />
              </label>
              <p className="text-xs text-muted">
                {totals.creditEligible
                  ? `Maksimal potongan 30% subtotal: ${formatRupiah(totals.maxCreatorCredit)}.`
                  : currentUser.creatorCredit <= 0
                    ? 'Belum ada saldo Creator Credit. Publikasikan racikanmu di Scent Lab untuk mulai mendapat +Rp 10.000/botol.'
                    : `Minimal subtotal ${formatRupiah(PRICING_CONFIG.creatorRewardRules.minSubtotalToRedeem)} untuk menukar Creator Credit (maks. 30% subtotal).`}
              </p>
            </div>
          </div>
        </div>

        <aside className="checkout-card" aria-label="Ringkasan pesanan">
          <h2>Ringkasan Pesanan ({items.reduce((s, i) => s + i.quantity, 0)} botol)</h2>

          <div className="checkout-mini-items">
            {items.map((item) => (
              <div className="checkout-mini-item" key={item.cartItemId}>
                <div>
                  <strong>
                    {item.name} × {item.quantity}
                  </strong>
                  <span className="text-muted">
                    {item.sizeMl} ml · {item.concentration}
                    {item.creatorHandle ? ` · ${item.creatorHandle}` : ''}
                  </span>
                </div>
                <strong>{formatRupiah(item.unitPrice * item.quantity)}</strong>
              </div>
            ))}
          </div>

          <div className="summary-lines" aria-live="polite">
            <div className="summary-line">
              <span>Subtotal Produk</span>
              <strong>{formatRupiah(totals.subtotal)}</strong>
            </div>
            <div className="summary-line">
              <span>Ongkir ({selectedShipping.courier})</span>
              <strong>{formatRupiah(totals.shippingCost)}</strong>
            </div>
            {totals.promoDiscount > 0 && (
              <div className="summary-line is-discount">
                <span>Diskon Promo ({totals.appliedPromo?.code})</span>
                <strong>-{formatRupiah(totals.promoDiscount)}</strong>
              </div>
            )}
            {totals.shippingDiscount > 0 && (
              <div className="summary-line is-discount">
                <span>Subsidi Ongkir ({totals.appliedPromo?.code})</span>
                <strong>-{formatRupiah(totals.shippingDiscount)}</strong>
              </div>
            )}
            {totals.creatorCreditUsed > 0 && (
              <div className="summary-line is-discount">
                <span>Creator Credit</span>
                <strong>-{formatRupiah(totals.creatorCreditUsed)}</strong>
              </div>
            )}
          </div>

          <div className="summary-grand">
            <span>Grand Total</span>
            <strong>{formatRupiah(totals.grandTotal)}</strong>
          </div>

          <Button type="button" onClick={handleOpenPayment} className="w-full">
            Pilih Pembayaran &amp; Bayar
          </Button>
          <Link to="/cart" className="btn btn-ghost w-full">
            Kembali ke Cart
          </Link>
        </aside>
      </div>

      <FakePaymentModal
        open={payModalOpen}
        amount={totals.grandTotal}
        onClose={() => setPayModalOpen(false)}
        onPaySuccess={handlePaymentSuccess}
      />
    </section>
  )
}