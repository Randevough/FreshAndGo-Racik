import { useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowsClockwiseIcon as RemixIcon } from '@phosphor-icons/react/dist/csr/ArrowsClockwise'
import { HeartIcon as Heart } from '@phosphor-icons/react/dist/csr/Heart'
import { ShoppingBagIcon as ShoppingBag } from '@phosphor-icons/react/dist/csr/ShoppingBag'
import { SILK_EASE, SPRING_TACTILE_POP } from '../../lib/motion'
import { calculateCustomPrice, formatConcentrationTag, formatRupiah } from '../../lib/scentPricing'
import { useStoreData } from '../../store/storeData'
import { Button } from '../ui'
import type { CommunityBlend, PerfumeNote } from '../../types'

interface BlendCardProps {
  blend: CommunityBlend
  notes: PerfumeNote[]
  liked: boolean
  index?: number
  onToggleLike: (blendId: string) => void
  onQuickBuy: (blend: CommunityBlend) => void
}

export default function BlendCard({
  blend,
  notes,
  liked,
  onToggleLike,
  onQuickBuy,
}: BlendCardProps) {
  const { bottleSizes } = useStoreData()
  const [burstKey, setBurstKey] = useState(0)

  const topNote = notes.find((n) => n.id === blend.composition.top.noteId)
  const midNote = notes.find((n) => n.id === blend.composition.middle.noteId)
  const baseNote = notes.find((n) => n.id === blend.composition.base.noteId)

  const outOfStock = [topNote, midNote, baseNote].some((n) => n && !n.inStock)

  const pricing = calculateCustomPrice({
    bottleSizeMl: blend.recommendedSize,
    concentration: blend.recommendedConcentration,
    composition: blend.composition,
    notes,
    bottleSizes,
  })

  const handleLikeClick = () => {
    if (!liked) setBurstKey((k) => k + 1)
    onToggleLike(blend.id)
  }

  return (
    <m.article
      layout="position"
      initial={false}
      transition={{
        duration: 0.2,
        ease: SILK_EASE,
      }}
      className="blend-card"
    >
      <div className="blend-card-top">
        <span className="fng-olfactive-sig">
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
          <span className="editorial-eyebrow">
            {blend.occasion} / {blend.dominantFamily}
          </span>
        </span>
        <div className="blend-card-badges">
          <span className="fng-conc-tag">
            {formatConcentrationTag(blend.recommendedConcentration)}
          </span>
          {blend.isRemix && blend.remixedFrom && (
            <span className="fng-tag-outline">
              <RemixIcon size={11} aria-hidden="true" /> Remixed from{' '}
              {blend.remixedFrom.creatorHandle}
            </span>
          )}
          {blend.featured && <span className="fng-tag-outline">Pilihan Atelier</span>}
          {outOfStock && <span className="fng-tag-danger">Sebagian bibit habis</span>}
        </div>
      </div>

      <div>
        <h2 className="blend-card-title">{blend.name}</h2>
        <p className="blend-card-creator">oleh {blend.creatorHandle}</p>
      </div>

      <div
        className="blend-ratio-bar"
        role="img"
        aria-label={`Komposisi ${blend.composition.top.pct}% ${topNote?.name}, ${blend.composition.middle.pct}% ${midNote?.name}, ${blend.composition.base.pct}% ${baseNote?.name}`}
      >
        <span
          style={{
            width: `${blend.composition.top.pct}%`,
            background: topNote?.colorHex ?? 'var(--color-line-strong)',
          }}
        />
        <span
          style={{
            width: `${blend.composition.middle.pct}%`,
            background: midNote?.colorHex ?? 'var(--color-line-strong)',
          }}
        />
        <span
          style={{
            width: `${blend.composition.base.pct}%`,
            background: baseNote?.colorHex ?? 'var(--color-line-strong)',
          }}
        />
      </div>

      <div className="blend-note-chips">
        {[
          { pct: blend.composition.top.pct, note: topNote },
          { pct: blend.composition.middle.pct, note: midNote },
          { pct: blend.composition.base.pct, note: baseNote },
        ].map(({ pct, note }, idx) => (
          <span
            key={note?.id ?? idx}
            className={`blend-note-chip ${note && !note.inStock ? 'is-out' : ''}`}
          >
            <span
              className="note-dot"
              style={{ background: note?.colorHex ?? 'var(--color-line)', width: 8, height: 8 }}
            />
            {pct}% {note?.name ?? 'Note'}
          </span>
        ))}
      </div>

      <p className="blend-card-desc">{blend.description}</p>

      <div className="blend-card-social">
        <button
          type="button"
          className="blend-like-btn"
          aria-pressed={liked}
          onClick={handleLikeClick}
        >
          <AnimatePresence>
            {burstKey > 0 && liked && (
              <m.span
                key={burstKey}
                className="like-wedge-burst"
                initial={{ opacity: 0.9, scale: 0.85 }}
                animate={{ opacity: 0, scale: 1.35 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: SILK_EASE }}
              />
            )}
          </AnimatePresence>
          <m.span
            key={`${liked}-${blend.likes}`}
            initial={{ scale: 0.85 }}
            animate={{ scale: liked ? [1.22, 1] : 1 }}
            transition={SPRING_TACTILE_POP}
            className="inline-flex"
          >
            <Heart size={14} weight={liked ? 'fill' : 'regular'} aria-hidden="true" />
          </m.span>
          <span>{blend.likes}</span>
        </button>

        <div className="flex items-center gap-3">
          <span>+Rp 10k Credit</span>
          <span>Dibeli {blend.purchaseCount}×</span>
        </div>
      </div>

      <div className="blend-card-price-row">
        <strong>{formatRupiah(pricing.finalPrice)}</strong>
        <span>
          {blend.recommendedSize} ml / {blend.recommendedConcentration}
        </span>
      </div>

      <div className="blend-card-actions">
        <Button
          type="button"
          onClick={() => onQuickBuy(blend)}
          disabled={outOfStock}
          style={{ padding: '10px 12px' }}
        >
          <ShoppingBag size={15} aria-hidden="true" />
          {outOfStock ? 'Bibit Habis' : '1-Click Buy'}
        </Button>
        <Link
          to={`/scent-lab?remix=${blend.id}`}
          className="btn btn-secondary"
          style={{ padding: '10px 12px' }}
        >
          <RemixIcon size={15} aria-hidden="true" /> Remix
        </Link>
      </div>
    </m.article>
  )
}