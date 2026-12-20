import { useEffect, useMemo, useState } from 'react'
import { ShoppingBagIcon as ShoppingBag } from '@phosphor-icons/react/dist/csr/ShoppingBag'
import { PRICING_CONFIG } from '../../data/seed'
import { calculateCustomPrice, formatRupiah } from '../../lib/scentPricing'
import { useStoreData } from '../../store/storeData'
import { Button } from '../ui'
import ModalShell from '../ModalShell'
import RollingPrice from '../RollingPrice'
import type {
  BottleSizeMl,
  CommunityBlend,
  ConcentrationCode,
  PerfumeNote,
} from '../../types'
import '../auth/auth.css'

interface QuickBuyModalProps {
  blend: CommunityBlend | null
  notes: PerfumeNote[]
  onClose: () => void
  onConfirm: (payload: {
    blend: CommunityBlend
    sizeMl: BottleSizeMl
    concentration: ConcentrationCode
    unitPrice: number
  }) => void
}

export default function QuickBuyModal({
  blend,
  notes,
  onClose,
  onConfirm,
}: QuickBuyModalProps) {
  const { bottleSizes } = useStoreData()
  const [sizeMl, setSizeMl] = useState<BottleSizeMl>(50)
  const [concentration, setConcentration] = useState<ConcentrationCode>('EDP')

  useEffect(() => {
    if (!blend) return
    setSizeMl(blend.recommendedSize)
    setConcentration(blend.recommendedConcentration)
  }, [blend])

  const pricing = useMemo(() => {
    if (!blend) return null
    return calculateCustomPrice({
      bottleSizeMl: sizeMl,
      concentration,
      composition: blend.composition,
      notes,
      bottleSizes,
    })
  }, [blend, sizeMl, concentration, notes, bottleSizes])

  const topNote = blend ? notes.find((n) => n.id === blend.composition.top.noteId) : undefined
  const midNote = blend ? notes.find((n) => n.id === blend.composition.middle.noteId) : undefined
  const baseNote = blend ? notes.find((n) => n.id === blend.composition.base.noteId) : undefined

  return (
    <ModalShell
      open={Boolean(blend && pricing)}
      onClose={onClose}
      titleId="quick-buy-title"
      title={blend ? `1-Click Buy - ${blend.name}` : '1-Click Buy'}
      subtitle={
        blend
          ? `Racikan oleh ${blend.creatorHandle} / Rekomendasi kreator: ${blend.recommendedSize} ml ${blend.recommendedConcentration}`
          : undefined
      }
      closeLabel="Tutup modal beli cepat"
    >
      {blend && pricing && (
        <>
          <div
            className="p-3 rounded-xl text-xs text-muted tabular-nums flex items-center gap-2.5"
            style={{ background: 'var(--color-paper)', border: '1px solid var(--color-line)' }}
          >
            <span className="fng-olfactive-dots" aria-hidden="true">
              <span
                className="fng-olfactive-dot"
                style={{ backgroundColor: topNote?.colorHex ?? '#B8B5AA' }}
              />
              <span
                className="fng-olfactive-dot"
                style={{ backgroundColor: midNote?.colorHex ?? '#B8B5AA' }}
              />
              <span
                className="fng-olfactive-dot"
                style={{ backgroundColor: baseNote?.colorHex ?? '#B8B5AA' }}
              />
            </span>
            <span>
              {blend.composition.top.pct}% {topNote?.name}, {blend.composition.middle.pct}%{' '}
              {midNote?.name}, {blend.composition.base.pct}% {baseNote?.name}
            </span>
          </div>

          <div className="field">
            <label>Ukuran Botol</label>
            <div className="choice-grid-3">
              {bottleSizes.map((b) => (
                <button
                  key={b.sizeMl}
                  type="button"
                  className="choice-card"
                  aria-pressed={sizeMl === b.sizeMl}
                  onClick={() => setSizeMl(b.sizeMl)}
                  style={sizeMl === b.sizeMl ? { background: 'var(--color-ink)' } : undefined}
                >
                  <strong>{b.sizeMl} ml</strong>
                  <span>Base {formatRupiah(b.basePrice)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Konsentrasi</label>
            <div className="choice-grid-3">
              {PRICING_CONFIG.concentrations.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  className="choice-card"
                  aria-pressed={concentration === c.code}
                  onClick={() => setConcentration(c.code)}
                  style={concentration === c.code ? { background: 'var(--color-ink)' } : undefined}
                >
                  <strong>{c.code}</strong>
                  <span>{c.longevity}</span>
                </button>
              ))}
            </div>
          </div>

          <div
            className="flex items-center justify-between pt-3"
            style={{ borderTop: '1px solid var(--color-line)' }}
          >
            <div>
              <span className="text-xs text-muted block">Harga Live</span>
              <strong className="text-xl">
                <RollingPrice amount={pricing.finalPrice} />
              </strong>
            </div>
            <Button
              type="button"
              onClick={() =>
                onConfirm({
                  blend,
                  sizeMl,
                  concentration,
                  unitPrice: pricing.finalPrice,
                })
              }
            >
              <ShoppingBag size={16} aria-hidden="true" /> Masuk Cart
            </Button>
          </div>
        </>
      )}
    </ModalShell>
  )
}