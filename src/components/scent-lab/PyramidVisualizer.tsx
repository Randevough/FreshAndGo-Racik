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
  const totalH = 204
  const gap = 4
  const usable = totalH - gap * 2
  const hTop = Math.max(36, Math.round((top.pct / 100) * usable))
  const hMid = Math.max(44, Math.round((middle.pct / 100) * usable))
  const hBase = Math.max(44, usable - hTop - hMid)

  const y0 = 12
  const y1 = y0 + hTop
  const y2 = y1 + gap
  const y3 = y2 + hMid
  const y4 = y3 + gap
  const y5 = y4 + hBase

  const xLeft = (y: number) => 120 - ((y - y0) / totalH) * 102
  const xRight = (y: number) => 120 + ((y - y0) / totalH) * 102

  const topPoints = `${xLeft(y0)},${y0} ${xRight(y0)},${y0} ${xRight(y1)},${y1} ${xLeft(y1)},${y1}`
  const midPoints = `${xLeft(y2)},${y2} ${xRight(y2)},${y2} ${xRight(y3)},${y3} ${xLeft(y3)},${y3}`
  const basePoints = `${xLeft(y4)},${y4} ${xRight(y4)},${y4} ${xRight(y5)},${y5} ${xLeft(y5)},${y5}`

  const style = {
    '--tier-top': top.note.colorHex,
    '--tier-middle': middle.note.colorHex,
    '--tier-base': base.note.colorHex,
  } as CSSProperties

  const tiers: { key: NoteLayer; label: string; data: PyramidTierData }[] = [
    { key: 'top', label: 'Top', data: top },
    { key: 'middle', label: 'Heart', data: middle },
    { key: 'base', label: 'Base', data: base },
  ]

  return (
    <div className="svg-stage" style={style}>
      <span className="svg-stage-title">Olfactory Pyramid (100%)</span>
      <svg
        className="pyramid-svg"
        viewBox="0 0 240 228"
        role="img"
        aria-label={`Piramida aroma: Top ${top.note.name} ${top.pct}%, Heart ${middle.note.name} ${middle.pct}%, Base ${base.note.name} ${base.pct}%`}
      >
        <m.polygon
          animate={{ points: topPoints }}
          transition={SPRING_LUXURY_MORPH}
          fill="var(--tier-top)"
          fillOpacity={activeLayer === 'top' ? 1 : 0.88}
          stroke="var(--color-ink)"
          strokeOpacity={activeLayer === 'top' ? 0.65 : 0.16}
          strokeWidth={activeLayer === 'top' ? 1.5 : 1}
          style={{ cursor: onSelectLayer ? 'pointer' : 'default' }}
          onClick={() => onSelectLayer?.('top')}
        />
        <text
          x="120"
          y={y0 + hTop * 0.64}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="var(--color-ink)"
          style={{ pointerEvents: 'none' }}
        >
          {top.pct}%
        </text>

        <m.polygon
          animate={{ points: midPoints }}
          transition={SPRING_LUXURY_MORPH}
          fill="var(--tier-middle)"
          fillOpacity={activeLayer === 'middle' ? 1 : 0.88}
          stroke="var(--color-ink)"
          strokeOpacity={activeLayer === 'middle' ? 0.65 : 0.16}
          strokeWidth={activeLayer === 'middle' ? 1.5 : 1}
          style={{ cursor: onSelectLayer ? 'pointer' : 'default' }}
          onClick={() => onSelectLayer?.('middle')}
        />
        <text
          x="120"
          y={y2 + hMid * 0.56}
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="var(--color-ink)"
          style={{ pointerEvents: 'none' }}
        >
          {middle.pct}%
        </text>

        <m.polygon
          animate={{ points: basePoints }}
          transition={SPRING_LUXURY_MORPH}
          fill="var(--tier-base)"
          fillOpacity={activeLayer === 'base' ? 1 : 0.9}
          stroke="var(--color-ink)"
          strokeOpacity={activeLayer === 'base' ? 0.65 : 0.16}
          strokeWidth={activeLayer === 'base' ? 1.5 : 1}
          style={{ cursor: onSelectLayer ? 'pointer' : 'default' }}
          onClick={() => onSelectLayer?.('base')}
        />
        <text
          x="120"
          y={y4 + hBase * 0.56}
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="#FFFFFF"
          style={{
            pointerEvents: 'none',
            paintOrder: 'stroke',
            stroke: 'rgba(17,18,16,0.52)',
            strokeWidth: '2.5px',
          }}
        >
          {base.pct}%
        </text>
      </svg>

      <div className="pyramid-legend">
        {tiers.map(({ key, label, data }) => {
          const isActive = activeLayer === key
          return (
            <button
              type="button"
              className={`pyramid-legend-row ${isActive ? 'is-active' : ''}`}
              key={key}
              onClick={() => onSelectLayer?.(key)}
            >
              {isActive && (
                <m.span
                  layoutId="fng-pyramid-active-bar"
                  className="pyramid-legend-active-bar"
                  transition={SPRING_SILK_PILL}
                />
              )}
              <span className="pyramid-legend-line1">
                <span className="pyramid-layer-tag">{label}</span>
                <strong>{data.note.name}</strong>
              </span>
              <span className="pyramid-legend-line2 tabular-nums">
                {data.pct}% ({data.ml.toFixed(2)} ml)
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
