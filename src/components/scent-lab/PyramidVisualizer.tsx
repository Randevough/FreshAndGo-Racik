import { m } from 'framer-motion'
import { SPRING_LUXURY_MORPH } from '../../lib/motion'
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
    { key: 'top', label: 'TOP', data: top },
    { key: 'middle', label: 'HEART', data: middle },
    { key: 'base', label: 'BASE', data: base },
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

          return (
            <button
              key={key}
              type="button"
              className={`pyramid-bar-row ${isActive ? 'is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onSelectLayer?.(key)}
            >
              <div className="pyramid-bar-meta">
                <span className="pyramid-bar-left">
                  <span
                    className="pyramid-note-dot"
                    style={{ backgroundColor: data.note.colorHex }}
                    aria-hidden="true"
                  />
                  <span className="pyramid-bar-layer">{label}</span>
                  <strong className="pyramid-bar-note">{data.note.name}</strong>
                </span>
                <span className="pyramid-bar-right tabular-nums">
                  <strong>{data.pct}%</strong>
                  <span>{data.ml.toFixed(1)} ml</span>
                </span>
              </div>

              <div className="pyramid-bar-track" aria-hidden="true">
                <m.div
                  className="pyramid-bar-fill"
                  initial={false}
                  animate={{ width: `${Math.max(10, Math.min(100, data.pct))}%` }}
                  transition={SPRING_LUXURY_MORPH}
                />
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
