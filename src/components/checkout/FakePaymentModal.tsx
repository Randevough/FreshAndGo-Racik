import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { ArrowRightIcon as ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { BankIcon as Bank } from '@phosphor-icons/react/dist/csr/Bank'
import { CheckIcon as Check } from '@phosphor-icons/react/dist/csr/Check'
import { CircleNotchIcon as CircleNotch } from '@phosphor-icons/react/dist/csr/CircleNotch'
import { ClockIcon as Clock } from '@phosphor-icons/react/dist/csr/Clock'
import { CopyIcon as Copy } from '@phosphor-icons/react/dist/csr/Copy'
import { LockSimpleIcon as Lock } from '@phosphor-icons/react/dist/csr/LockSimple'
import { QrCodeIcon as QrCode } from '@phosphor-icons/react/dist/csr/QrCode'
import { WalletIcon as Wallet } from '@phosphor-icons/react/dist/csr/Wallet'
import { SILK_EASE } from '../../lib/motion'
import { formatRupiah } from '../../lib/scentPricing'
import { PaymentBrandLogo, QrisLogo, type PaymentBrand } from '../ui/BrandLogos'
import ModalShell from '../ModalShell'
import type { PaymentMethod } from '../../types'

type PaymentStage = 'idle' | 'verifying' | 'success'
type BankBrand = Extract<PaymentBrand, 'BCA' | 'Mandiri' | 'BNI'>
type WalletBrand = Extract<PaymentBrand, 'GoPay' | 'OVO' | 'DANA' | 'ShopeePay'>

const METHOD_ITEMS: Array<{ key: PaymentMethod; label: string }> = [
  { key: 'QRIS', label: 'QRIS' },
  { key: 'Virtual Account', label: 'Virtual Acc' },
  { key: 'E-Wallet', label: 'E-Wallet' },
]

const VA_BANKS: Array<{ bank: BankBrand; number: string }> = [
  { bank: 'BCA', number: '8801 0812 9402 1188' },
  { bank: 'Mandiri', number: '8950 8081 2940 2118' },
  { bank: 'BNI', number: '8277 0812 9402 1188' },
]

const EWALLETS: WalletBrand[] = ['GoPay', 'OVO', 'DANA', 'ShopeePay']
const EWALLET_NUMBER = '085946522332'
const EWALLET_DISPLAY_NUMBER = '0859-4652-2332'
const EWALLET_ACCOUNT_NAME = 'Admin Fresh & Go'
const QRIS_SUPPORTED: PaymentBrand[] = ['GoPay', 'OVO', 'DANA', 'ShopeePay', 'BCA']

// Dense 25x25 realistic QRIS matrix (finder patterns, timing lines, alignment, data modules)
const QR_MATRIX: string[] = [
  '1111111010110101001111111',
  '1000001001101011001000001',
  '1011101011010010101011101',
  '1011101000111001001011101',
  '1011101010010110101011101',
  '1000001011001001001000001',
  '1111111010101010101111111',
  '0000000011010110000000000',
  '1011011101101001101101011',
  '0100100010011100010010100',
  '1101111011100011101110110',
  '0010010100011010010101001',
  '1011101011010101101011101',
  '0100010100101100010100010',
  '1101101110110011101101101',
  '0010100001001100100010010',
  '1011011011101011111101101',
  '0000000010010101000100110',
  '1111111011101011010111001',
  '1000001000110101000101010',
  '1011101011001111111110101',
  '1011101001101000101001110',
  '1011101010011101010110001',
  '1000001011100010101001101',
  '1111111001011101100110111',
]

function DenseQrisMatrix() {
  return (
    <svg
      width="124"
      height="124"
      viewBox="0 0 25 25"
      shapeRendering="crispEdges"
      role="img"
      aria-label="Kode QRIS Fresh & Go Atelier"
    >
      <rect width="25" height="25" fill="#FFFFFF" />
      {QR_MATRIX.map((row, y) =>
        row.split('').map((cell, x) =>
          cell === '1' ? (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#111210" />
          ) : null,
        ),
      )}
    </svg>
  )
}

interface FakePaymentModalProps {
  open: boolean
  amount: number
  onClose: () => void
  onPaySuccess: (method: PaymentMethod) => void
}

function MethodIcon({ method }: { method: PaymentMethod }) {
  if (method === 'QRIS') return <QrCode size={15} aria-hidden="true" />
  if (method === 'Virtual Account') return <Bank size={15} aria-hidden="true" />
  return <Wallet size={15} aria-hidden="true" />
}

export default function FakePaymentModal({
  open,
  amount,
  onClose,
  onPaySuccess,
}: FakePaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>('QRIS')
  const [vaBank, setVaBank] = useState<BankBrand>(VA_BANKS[0].bank)
  const [ewallet, setEwallet] = useState<WalletBrand>(EWALLETS[0])
  const [copied, setCopied] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(899)
  const [stage, setStage] = useState<PaymentStage>('idle')
  const [invoiceRef, setInvoiceRef] = useState('INV-FNG-20261216')

  const copyTimerRef = useRef<number | null>(null)
  const verifyTimerRef = useRef<number | null>(null)
  const successTimerRef = useRef<number | null>(null)

  const clearFlowTimers = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
    if (verifyTimerRef.current !== null) {
      window.clearTimeout(verifyTimerRef.current)
      verifyTimerRef.current = null
    }
    if (successTimerRef.current !== null) {
      window.clearTimeout(successTimerRef.current)
      successTimerRef.current = null
    }
  }

  useEffect(() => {
    if (!open) {
      clearFlowTimers()
      setStage('idle')
      setCopied(false)
      return
    }
    setSecondsLeft(899)
    setStage('idle')
    setInvoiceRef(`INV-FNG-${String(Date.now()).slice(-6)}`)
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => {
      window.clearInterval(timer)
      clearFlowTimers()
    }
  }, [open])

  const activeVa = VA_BANKS.find((v) => v.bank === vaBank) ?? VA_BANKS[0]
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')
  const isBusy = stage !== 'idle'

  const copyValue = (value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {})
    setCopied(true)
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false)
      copyTimerRef.current = null
    }, 1500)
  }

  const handleConfirm = () => {
    if (stage !== 'idle') return
    setStage('verifying')
    verifyTimerRef.current = window.setTimeout(() => {
      setStage('success')
      successTimerRef.current = window.setTimeout(() => {
        onPaySuccess(method)
      }, 900)
    }, 700)
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="fake-pay-title"
      title="Selesaikan Pembayaran"
      size="payment"
      disableClose={isBusy}
      closeLabel="Tutup modal pembayaran"
      headerBadge={
        <span className="pay-trust-pill">
          <Lock size={11} weight="bold" aria-hidden="true" />
          Pembayaran Aman
        </span>
      }
      footer={
        <div className="pay-modal-footer">
          <button
            type="button"
            className="btn btn-primary w-full"
            disabled={isBusy}
            onClick={handleConfirm}
          >
            {stage === 'idle' && (
              <>
                Konfirmasi Pembayaran
                <ArrowRight className="arrow-motion arrow-right" size={16} aria-hidden="true" />
              </>
            )}
            {stage === 'verifying' && (
              <>
                <CircleNotch size={16} className="pay-spinner" aria-hidden="true" />
                Memverifikasi pembayaran...
              </>
            )}
            {stage === 'success' && (
              <>
                <Check size={16} weight="bold" aria-hidden="true" />
                Pembayaran Terkonfirmasi
              </>
            )}
          </button>
          <button
            type="button"
            className="pay-cancel-link"
            disabled={isBusy}
            onClick={onClose}
          >
            Batalkan &amp; kembali ke Checkout
          </button>
          <p className="pay-ssl-note">
            <Lock size={11} aria-hidden="true" />
            <span>Transaksi terenkripsi SSL 256-bit | Diproses otomatis</span>
          </p>
        </div>
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {stage === 'success' ? (
          <m.div
            key="pay-success"
            className="pay-success-view"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: SILK_EASE }}
          >
            <div className="pay-success-icon" aria-hidden="true">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                <m.circle
                  cx="32"
                  cy="32"
                  r="29"
                  stroke="var(--color-success)"
                  strokeWidth="2.5"
                  fill="#EDF7F2"
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.26, ease: SILK_EASE }}
                />
                <m.path
                  d="M20 33.5L28.2 41.5L44.5 24"
                  stroke="var(--color-success)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.42, delay: 0.08, ease: SILK_EASE }}
                />
              </svg>
            </div>
            <h3 className="pay-success-title">Pembayaran Berhasil</h3>
            <p className="pay-success-summary tabular-nums">
              {formatRupiah(amount)} via {method}
            </p>
            <p className="pay-success-sub tabular-nums">{invoiceRef} | Mengarahkan ke pesanan...</p>
          </m.div>
        ) : (
          <m.div
            key="pay-checkout-flow"
            className="pay-body-stack"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: SILK_EASE }}
          >
            {/* Amount Hero Strip */}
            <div className="pay-hero-strip">
              <div className="pay-hero-top">
                <div className="pay-hero-labels">
                  <span className="editorial-eyebrow">Total Tagihan</span>
                  <span className="pay-invoice-id tabular-nums">{invoiceRef}</span>
                </div>
                <span
                  className="pay-countdown tabular-nums"
                  aria-label={`Batas waktu ${mins} menit ${secs} detik`}
                >
                  <Clock size={12} aria-hidden="true" />
                  {mins}:{secs}
                </span>
              </div>
              <strong className="pay-hero-amount tabular-nums">{formatRupiah(amount)}</strong>
            </div>

            {/* Segmented Method Tray */}
            <div className="pay-segmented-tray" role="tablist" aria-label="Pilih metode pembayaran">
              {METHOD_ITEMS.map((item) => {
                const isSelected = method === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    disabled={isBusy}
                    className={`pay-segmented-btn${isSelected ? ' is-active' : ''}`}
                    onClick={() => {
                      setMethod(item.key)
                      setCopied(false)
                    }}
                  >
                    {isSelected && (
                      <m.span
                        layoutId="payment-method-pill"
                        className="pay-segmented-pill"
                        transition={{ duration: 0.22, ease: SILK_EASE }}
                      />
                    )}
                    <span className="pay-segmented-label">
                      <MethodIcon method={item.key} />
                      <span>{item.label}</span>
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Uniform-Height Tab Panel Stage (0 Layout Shift) */}
            <div className="pay-panel-stage">
              <AnimatePresence mode="wait" initial={false}>
                {method === 'QRIS' && (
                  <m.div
                    key="tab-qris"
                    className="pay-panel-content"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: SILK_EASE }}
                  >
                    <div className="pay-qris-header">
                      <QrisLogo height={16} />
                      <span className="pay-nmid tabular-nums">NMID: ID1026FRESHGO</span>
                    </div>
                    <div className="pay-qr-frame">
                      <span className="pay-qr-corner is-tl" aria-hidden="true" />
                      <span className="pay-qr-corner is-tr" aria-hidden="true" />
                      <span className="pay-qr-corner is-bl" aria-hidden="true" />
                      <span className="pay-qr-corner is-br" aria-hidden="true" />
                      <div className="pay-qr-box">
                        <span className="pay-qr-scanline" aria-hidden="true" />
                        <DenseQrisMatrix />
                      </div>
                    </div>
                    <div className="pay-supported-logos" aria-label="Didukung oleh GoPay, OVO, DANA, ShopeePay, BCA">
                      {QRIS_SUPPORTED.map((brand) => (
                        <PaymentBrandLogo key={brand} brand={brand} height={15} />
                      ))}
                    </div>
                  </m.div>
                )}

                {method === 'Virtual Account' && (
                  <m.div
                    key="tab-va"
                    className="pay-panel-content"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: SILK_EASE }}
                  >
                    <span className="pay-panel-heading">Pilih Bank Virtual Account</span>
                    <div className="pay-choice-row" role="group" aria-label="Pilih bank">
                      {VA_BANKS.map((item) => (
                        <button
                          key={item.bank}
                          type="button"
                          className="pay-brand-pill"
                          aria-pressed={vaBank === item.bank}
                          disabled={isBusy}
                          onClick={() => {
                            setVaBank(item.bank)
                            setCopied(false)
                          }}
                        >
                          <PaymentBrandLogo brand={item.bank} height={16} />
                        </button>
                      ))}
                    </div>
                    <div className="va-box">
                      <div className="va-number-group">
                        <div className="va-bank-head">
                          <PaymentBrandLogo brand={activeVa.bank} height={14} />
                          <span className="editorial-eyebrow">Virtual Account</span>
                        </div>
                        <strong className="va-number tabular-nums">{activeVa.number}</strong>
                      </div>
                      <button
                        type="button"
                        className={`va-copy-btn${copied ? ' is-copied' : ''}`}
                        onClick={() => copyValue(activeVa.number.replace(/\s+/g, ''))}
                      >
                        {copied ? (
                          <>
                            <Check size={14} weight="bold" aria-hidden="true" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy size={14} aria-hidden="true" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="pay-panel-caption">
                      Transfer tepat <strong>{formatRupiah(amount)}</strong> ke Virtual Account{' '}
                      {activeVa.bank}.
                    </p>
                  </m.div>
                )}

                {method === 'E-Wallet' && (
                  <m.div
                    key="tab-ewallet"
                    className="pay-panel-content"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: SILK_EASE }}
                  >
                    <span className="pay-panel-heading">Pilih Dompet Digital</span>
                    <div className="pay-choice-row" role="group" aria-label="Pilih e-wallet">
                      {EWALLETS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          className="pay-brand-pill"
                          aria-pressed={ewallet === item}
                          disabled={isBusy}
                          onClick={() => {
                            setEwallet(item)
                            setCopied(false)
                          }}
                        >
                          <PaymentBrandLogo brand={item} height={16} />
                        </button>
                      ))}
                    </div>
                    <div className="va-box">
                      <div className="va-number-group">
                        <div className="va-bank-head">
                          <PaymentBrandLogo brand={ewallet} height={14} />
                          <span className="editorial-eyebrow">Nomor Tujuan</span>
                        </div>
                        <strong className="va-number tabular-nums">{EWALLET_DISPLAY_NUMBER}</strong>
                        <span className="va-account-name">a.n. {EWALLET_ACCOUNT_NAME}</span>
                      </div>
                      <button
                        type="button"
                        className={`va-copy-btn${copied ? ' is-copied' : ''}`}
                        onClick={() => copyValue(EWALLET_NUMBER)}
                      >
                        {copied ? (
                          <>
                            <Check size={14} weight="bold" aria-hidden="true" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy size={14} aria-hidden="true" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="pay-panel-caption">
                      Transfer tepat <strong>{formatRupiah(amount)}</strong> ke{' '}
                      <strong>{ewallet}</strong> a.n. {EWALLET_ACCOUNT_NAME}.
                    </p>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </ModalShell>
  )
}
