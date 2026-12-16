import { CheckIcon as Check } from '@phosphor-icons/react/dist/csr/Check'
import { formatRupiah } from '../../lib/scentPricing'

const FREE_SHIPPING_THRESHOLD = 300_000

export default function FreeShippingBar({
  subtotal,
  compact = false,
}: {
  subtotal: number
  compact?: boolean
}) {
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)
  const met = remaining === 0
  const pct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100))

  return (
    <div
      className={`fng-shipping-progress${compact ? ' is-compact' : ''}${met ? ' is-met' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="fng-shipping-progress-row">
        <span className="fng-shipping-progress-text">
          {met ? (
            <>
              <Check size={13} weight="bold" aria-hidden="true" />
              <span>Gratis Ongkir aktif (ONGKIRFREE)</span>
            </>
          ) : (
            <span>
              Tambah <strong>{formatRupiah(remaining)}</strong> lagi untuk Gratis Ongkir
            </span>
          )}
        </span>
        <span className="fng-shipping-progress-pct tabular-nums">{pct}%</span>
      </div>
      <div className="fng-shipping-track" aria-hidden="true">
        <div className="fng-shipping-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
