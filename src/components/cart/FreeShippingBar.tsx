import { useMemo } from 'react'
import { CheckIcon as Check } from '@phosphor-icons/react/dist/csr/Check'
import { getFreeShippingPromo } from '../../lib/promos'
import { fillCopy, splitCopy } from '../../lib/storefront'
import { formatRupiah } from '../../lib/scentPricing'
import { useStoreData } from '../../store/storeData'

export default function FreeShippingBar({
  subtotal,
  compact = false,
}: {
  subtotal: number
  compact?: boolean
}) {
  const { promoCodes, storefront } = useStoreData()
  const promo = useMemo(() => getFreeShippingPromo(promoCodes), [promoCodes])
  const copy = storefront.freeShipping

  // No live free-shipping promo, or the bar is switched off in Admin: nothing to promise.
  if (!promo || !copy.enabled) return null

  const threshold = Math.max(1, promo.minSubtotal)
  const remaining = Math.max(0, threshold - subtotal)
  const met = remaining === 0
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100))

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
              <span>{fillCopy(copy.metCopy, { kode: promo.code, jumlah: formatRupiah(threshold) })}</span>
            </>
          ) : (
            <span>
              {splitCopy(copy.progressCopy, '{jumlah}').map((part, i, all) => (
                <span key={i}>
                  {fillCopy(part, { kode: promo.code })}
                  {i < all.length - 1 && <strong>{formatRupiah(remaining)}</strong>}
                </span>
              ))}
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
