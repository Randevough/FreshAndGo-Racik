import { useEffect, useState } from 'react'
import { CheckCircleIcon as CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { CopyIcon as Copy } from '@phosphor-icons/react/dist/csr/Copy'
import { formatRupiah } from '../../lib/scentPricing'
import { Button } from '../ui'
import ModalShell from '../ModalShell'
import type { PaymentMethod } from '../../types'
import '../auth/auth.css'

const METHODS: PaymentMethod[] = ['QRIS', 'Virtual Account', 'E-Wallet']
const VA_BANKS = [
  { bank: 'BCA', number: '8801 0812 9402 1188' },
  { bank: 'Mandiri', number: '8950 8081 2940 2118' },
  { bank: 'BNI', number: '8277 0812 9402 1188' },
]
const EWALLETS = ['GoPay', 'OVO', 'ShopeePay']

interface FakePaymentModalProps {
  open: boolean
  amount: number
  onClose: () => void
  onPaySuccess: (method: PaymentMethod) => void
}

export default function FakePaymentModal({
  open,
  amount,
  onClose,
  onPaySuccess,
}: FakePaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>('QRIS')
  const [vaBank, setVaBank] = useState(VA_BANKS[0].bank)
  const [ewallet, setEwallet] = useState(EWALLETS[0])
  const [copied, setCopied] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(899)

  useEffect(() => {
    if (!open) return
    setSecondsLeft(899)
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [open])

  const activeVa = VA_BANKS.find((v) => v.bank === vaBank) ?? VA_BANKS[0]
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')

  const copyVa = () => {
    navigator.clipboard?.writeText(activeVa.number.replace(/\s+/g, '')).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="fake-pay-title"
      title="Pembayaran Demo (Fake Gateway)"
      subtitle={`Total tagihan: ${formatRupiah(amount)} (Berlaku ${mins}:${secs})`}
      closeLabel="Tutup modal pembayaran"
    >
      <div className="pay-method-tabs" role="tablist" aria-label="Pilih metode pembayaran">
        {METHODS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={method === item}
            className="pay-method-tab"
            onClick={() => setMethod(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {method === 'QRIS' && (
        <div className="pay-panel">
          <span className="text-xs font-semibold">Scan QRIS Fresh &amp; Go Perfume</span>
          <svg
            width="148"
            height="148"
            viewBox="0 0 148 148"
            role="img"
            aria-label="Kode QRIS simulasi"
            style={{
              background: 'var(--color-surface)',
              padding: 8,
              borderRadius: 12,
              border: '1px solid var(--color-line)',
            }}
          >
            <rect x="8" y="8" width="34" height="34" fill="none" stroke="var(--color-ink)" strokeWidth="6" />
            <rect x="18" y="18" width="14" height="14" fill="var(--color-ink)" />
            <rect x="106" y="8" width="34" height="34" fill="none" stroke="var(--color-ink)" strokeWidth="6" />
            <rect x="116" y="18" width="14" height="14" fill="var(--color-ink)" />
            <rect x="8" y="106" width="34" height="34" fill="none" stroke="var(--color-ink)" strokeWidth="6" />
            <rect x="18" y="116" width="14" height="14" fill="var(--color-ink)" />
            <rect x="54" y="12" width="10" height="10" fill="var(--color-ink)" />
            <rect x="74" y="12" width="18" height="10" fill="var(--color-ink)" />
            <rect x="54" y="32" width="22" height="10" fill="var(--color-ink)" />
            <rect x="86" y="32" width="10" height="22" fill="var(--color-ink)" />
            <rect x="14" y="56" width="14" height="10" fill="var(--color-ink)" />
            <rect x="38" y="56" width="24" height="10" fill="var(--color-ink)" />
            <rect x="64" y="64" width="20" height="20" rx="4" fill="var(--color-gold)" />
            <rect x="96" y="62" width="16" height="12" fill="var(--color-ink)" />
            <rect x="122" y="56" width="14" height="26" fill="var(--color-ink)" />
            <rect x="14" y="78" width="24" height="14" fill="var(--color-ink)" />
            <rect x="54" y="96" width="14" height="14" fill="var(--color-ink)" />
            <rect x="78" y="96" width="22" height="10" fill="var(--color-ink)" />
            <rect x="110" y="96" width="26" height="14" fill="var(--color-ink)" />
            <rect x="54" y="120" width="26" height="14" fill="var(--color-ink)" />
            <rect x="90" y="118" width="16" height="18" fill="var(--color-ink)" />
            <rect x="116" y="122" width="20" height="12" fill="var(--color-ink)" />
          </svg>
          <span className="text-xs text-muted">
            Simulasi demo UAS: klik tombol di bawah untuk menyelesaikan pembayaran instan.
          </span>
        </div>
      )}

      {method === 'Virtual Account' && (
        <div className="pay-panel">
          <div className="flex flex-wrap gap-2 justify-center">
            {VA_BANKS.map((item) => (
              <button
                key={item.bank}
                type="button"
                className="filter-chip"
                aria-pressed={vaBank === item.bank}
                onClick={() => setVaBank(item.bank)}
              >
                {item.bank} VA
              </button>
            ))}
          </div>
          <div className="va-box">
            <span>{activeVa.number}</span>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 34, padding: '4px 8px' }}
              onClick={copyVa}
            >
              <Copy size={15} aria-hidden="true" /> {copied ? 'Disalin' : 'Salin'}
            </button>
          </div>
          <span className="text-xs text-muted">
            Transfer tepat {formatRupiah(amount)} ke Virtual Account {activeVa.bank}.
          </span>
        </div>
      )}

      {method === 'E-Wallet' && (
        <div className="pay-panel">
          <div className="flex flex-wrap gap-2 justify-center">
            {EWALLETS.map((item) => (
              <button
                key={item}
                type="button"
                className="filter-chip"
                aria-pressed={ewallet === item}
                onClick={() => setEwallet(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">
            Permintaan pembayaran <strong>{formatRupiah(amount)}</strong> akan dikirim ke akun{' '}
            <strong>{ewallet}</strong> kamu.
          </p>
        </div>
      )}

      <div className="grid gap-2">
        <Button type="button" onClick={() => onPaySuccess(method)} className="w-full">
          <CheckCircle size={17} aria-hidden="true" /> Simulasi Bayar Berhasil
        </Button>
        <Button type="button" variant="secondary" onClick={onClose} className="w-full">
          Batalkan / Bayar Nanti
        </Button>
      </div>
    </ModalShell>
  )
}