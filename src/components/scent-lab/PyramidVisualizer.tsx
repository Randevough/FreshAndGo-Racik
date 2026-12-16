import type { CSSProperties } from 'react'
import { m } from 'framer-motion'
import { SPRING_LUXURY_MORPH, SPRING_SILK_PILL } from '../../lib/motion'
import type { NoteLayer, PerfumeNote } from '../../types'

interface PyramidTierData {
  note: PerfumeNote
  pct: number
  ml: number
}

interface PyramidVisualizerProps {
  top: PyramidTierData
  middle: PyramidTierData
  base: PyramidTierData
  activeLayer?: NoteLayer
  onSelectLayer?: (layer: NoteLayer) => void
}

export default function PyramidVisualizer({
  top,
  middle,
  base,
  activeLayer,
  onSelectLayer,
}: PyramidVisualizerProps) {
  const tiers: { key: NoteLayer; label: string; data: PyramidTierData }[] = [
    { key: 'top', label: 'Top', data: top },
    { key: 'middle', label: 'Heart', data: middle },
    { key: 'base', label: 'Base', data: base },
  ]

  return (
    <div
      className="pyramid-stage"
      role="region"
      aria-label={`Proporsi piramida aroma: Top ${top.note.name} ${top.pct}%, Heart ${middle.note.name} ${middle.pct}%, Base ${base.note.name} ${base.pct}%`}
    >
      <div className="pyramid-stage-head">
        <span className="editorial-eyebrow">Proporsi Piramida</span>
        <span className="pyramid-stage-total tabular-nums">100%</span>
      </div>

      <div className="pyramid-bars">
        {tiers.map(({ key, label, data }) => {
          const isActive = activeLayer === key
          const barStyle = {
            '--bar-color': data.note.colorHex,
          } as CSSProperties

          return (
            <button
              key={key}
              type="button"
              className={`pyramid-bar-row ${isActive ? 'is-active' : ''}`}
              style={barStyle}
              aria-pressed={isActive}
              onClick={() => onSelectLayer?.(key)}
            >
              {isActive && (
                <m.span
                  layoutId="fng-pyramid-active-bar"
                  className="pyramid-bar-active-indicator"
                  transition={SPRING_SILK_PILL}
                />
              )}

              <div className="pyramid-bar-track" aria-hidden="true">
                <m.div
                  className="pyramid-bar-fill"
                  initial={false}
                  animate={{ width: `${Math.max(12, Math.min(100, data.pct))}%` }}
                  transition={SPRING_LUXURY_MORPH}
                />
              </div>

              <div className="pyramid-bar-meta">
                <span className="pyramid-bar-left">
                  <span className="pyramid-bar-layer">{label}</span>
                  <strong className="pyramid-bar-note">{data.note.name}</strong>
                </span>
                <span className="pyramid-bar-right tabular-nums">
                  <strong>{data.pct}%</strong>
                  <span>{data.ml.toFixed(1)} ml</span>
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
