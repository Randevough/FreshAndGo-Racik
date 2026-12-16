import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { SILK_EASE, SPRING_LUXURY_MORPH } from '../../lib/motion'
import type { BottleSizeMl, ConcentrationCode } from '../../types'

interface BottlePreviewProps {
  labelName: string
  labelSubtitle: string
  sizeMl: BottleSizeMl
  concentration: ConcentrationCode
  topColor: string
  middleColor: string
  baseColor: string
  dominantColor?: string
  sprayKey?: number
}

const CONC_LABEL: Record<ConcentrationCode, string> = {
  EDT: 'EAU DE TOILETTE',
  EDP: 'EAU DE PARFUM',
  Extrait: 'EXTRAIT DE PARFUM',
}

const FILL_SCALE_BY_SIZE: Record<BottleSizeMl, number> = {
  30: 0.72,
  50: 0.86,
  100: 1,
}

export default function BottlePreview({
  labelName,
  labelSubtitle,
  sizeMl,
  concentration,
  topColor,
  middleColor,
  baseColor,
  dominantColor,
  sprayKey = 0,
}: BottlePreviewProps) {
  const displayName = (labelName.trim() || 'Racikan Kustom').slice(0, 24)
  const rawSub = labelSubtitle.trim()
  const displaySub = (rawSub || 'Bespoke Lab Edition').slice(0, 36)
  const subLabel = rawSub
    ? /^crafted/i.test(rawSub)
      ? displaySub
      : `Crafted: ${displaySub}`
    : displaySub
  const [showPuff, setShowPuff] = useState(false)
  const [sweepKey, setSweepKey] = useState(0)
  const mountedRef = useRef(false)

  // Organic 380-450ms mist dissipation on Randomize / Add to Cart
  useEffect(() => {
    if (!sprayKey) return
    setShowPuff(true)
    const timer = window.setTimeout(() => setShowPuff(false), 460)
    return () => window.clearTimeout(timer)
  }, [sprayKey])

  // 550ms diagonal glass specular light sweep whenever note colors or bottle size change
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    setSweepKey((k) => k + 1)
  }, [topColor, middleColor, baseColor, sizeMl])

  const style = {
    '--liquid-top': topColor,
    '--liquid-mid': middleColor,
    '--liquid-base': baseColor,
    '--aura-color': dominantColor ?? middleColor,
  } as CSSProperties

  const fillScale = FILL_SCALE_BY_SIZE[sizeMl]
  const labelKey = `${displayName}-${subLabel}-${concentration}-${sizeMl}`

  return (
    <div className="svg-stage bottle-stage" style={style}>
      <span className="svg-stage-title">Live Bottle Preview</span>
      <div className="bottle-canvas">
        <div className="bottle-aura" aria-hidden="true" />
        <svg
          className="bottle-svg"
          viewBox="0 0 220 272"
          role="img"
          aria-label={`Preview botol ${displayName}, ${sizeMl} ml ${CONC_LABEL[concentration]}`}
        >
          <defs>
            <linearGradient id="fng-liquid-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" style={{ stopColor: 'var(--liquid-top)', stopOpacity: 0.48 }} />
              <stop offset="50%" style={{ stopColor: 'var(--liquid-mid)', stopOpacity: 0.62 }} />
              <stop offset="100%" style={{ stopColor: 'var(--liquid-base)', stopOpacity: 0.78 }} />
            </linearGradient>
            <linearGradient id="fng-glass-shine" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
              <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.08" />
              <stop offset="85%" stopColor="#FFFFFF" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.34" />
            </linearGradient>
            <linearGradient id="fng-specular-sweep" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.46" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="fng-mist-top" cx="50%" cy="50%" r="50%">
              <stop offset="0%" style={{ stopColor: 'var(--liquid-top)', stopOpacity: 0.55 }} />
              <stop offset="100%" style={{ stopColor: 'var(--liquid-top)', stopOpacity: 0 }} />
            </radialGradient>
            <radialGradient id="fng-mist-mid" cx="50%" cy="50%" r="50%">
              <stop offset="0%" style={{ stopColor: 'var(--liquid-mid)', stopOpacity: 0.48 }} />
              <stop offset="100%" style={{ stopColor: 'var(--liquid-mid)', stopOpacity: 0 }} />
            </radialGradient>
            <radialGradient id="fng-mist-base" cx="50%" cy="50%" r="50%">
              <stop offset="0%" style={{ stopColor: 'var(--liquid-base)', stopOpacity: 0.44 }} />
              <stop offset="100%" style={{ stopColor: 'var(--liquid-base)', stopOpacity: 0 }} />
            </radialGradient>
            <clipPath id="fng-glass-clip">
              <rect x="46" y="80" width="128" height="170" rx="16" />
            </clipPath>
            <clipPath id="fng-inner-liquid-clip">
              <rect x="50" y="86" width="120" height="146" rx="10" />
            </clipPath>
          </defs>

          {/* 380-450ms Organic 3-layer Perfume Mist Dissipation */}
          <AnimatePresence>
            {showPuff && (
              <g key={sprayKey}>
                <m.circle
                  cx="110"
                  cy="16"
                  r="14"
                  fill="url(#fng-mist-mid)"
                  initial={{ opacity: 0.85, scale: 0.45, y: 10 }}
                  animate={{ opacity: 0, scale: 1.85, y: -14 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.42, ease: SILK_EASE }}
                  style={{ transformOrigin: '110px 16px' }}
                />
                <m.circle
                  cx="92"
                  cy="18"
                  r="11"
                  fill="url(#fng-mist-top)"
                  initial={{ opacity: 0.78, scale: 0.4, x: 10, y: 8 }}
                  animate={{ opacity: 0, scale: 1.6, x: -12, y: -10 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.38, delay: 0.03, ease: SILK_EASE }}
                  style={{ transformOrigin: '92px 18px' }}
                />
                <m.circle
                  cx="128"
                  cy="18"
                  r="11"
                  fill="url(#fng-mist-base)"
                  initial={{ opacity: 0.78, scale: 0.4, x: -10, y: 8 }}
                  animate={{ opacity: 0, scale: 1.65, x: 12, y: -12 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.44, delay: 0.05, ease: SILK_EASE }}
                  style={{ transformOrigin: '128px 18px' }}
                />
              </g>
            )}
          </AnimatePresence>

          {/* Soft base shadow */}
          <ellipse cx="110" cy="258" rx="64" ry="7" fill="var(--color-ink)" fillOpacity="0.09" />

          {/* Matte Carbon atomizer cap */}
          <rect x="82" y="28" width="56" height="36" rx="7" fill="var(--color-ink)" />
          <rect x="88" y="32" width="8" height="28" rx="3" fill="#FFFFFF" fillOpacity="0.14" />

          {/* Brushed monochrome collar ring */}
          <rect x="90" y="64" width="40" height="5" rx="2" fill="var(--color-line-strong)" />
          <rect
            x="92"
            y="69"
            width="36"
            height="9"
            rx="2"
            fill="var(--color-line)"
            stroke="var(--color-ink)"
            strokeOpacity="0.18"
          />

          {/* Apothecary glass body fill (behind liquid) */}
          <rect
            x="44"
            y="78"
            width="132"
            height="174"
            rx="16"
            fill="var(--color-surface)"
          />

          {/* Morphing 3-layer perfume liquid strictly clipped inside inner glass cavity (y=86..232) */}
          <g clipPath="url(#fng-inner-liquid-clip)">
            <m.g
              animate={{ scaleY: fillScale }}
              transition={SPRING_LUXURY_MORPH}
              style={{ transformOrigin: '110px 232px' }}
            >
              <rect x="50" y="86" width="120" height="146" rx="8" fill="url(#fng-liquid-grad)" />
              <path
                d="M52 94 Q82 88 110 94 T168 94"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.55"
                strokeWidth="2"
              />
            </m.g>
          </g>

          {/* Glass reflection overlay */}
          <rect x="48" y="82" width="124" height="166" rx="12" fill="url(#fng-glass-shine)" />

          {/* 550ms Diagonal Glass Specular Light Sweep on note / size change */}
          <g clipPath="url(#fng-glass-clip)" style={{ pointerEvents: 'none' }}>
            {sweepKey > 0 && (
              <m.rect
                key={sweepKey}
                x="-60"
                y="60"
                width="64"
                height="220"
                fill="url(#fng-specular-sweep)"
                initial={{ x: -80, opacity: 0.9 }}
                animate={{ x: 260, opacity: 0 }}
                transition={{ duration: 0.55, ease: SILK_EASE }}
                style={{ transform: 'skewX(-18deg)' }}
              />
            )}
          </g>

          {/* Thick glass base (rendered above liquid layer) */}
          <rect
            x="50"
            y="232"
            width="120"
            height="14"
            rx="6"
            fill="var(--color-paper)"
            fillOpacity="0.88"
          />

          {/* Crisp outer bottle glass stroke (rendered above liquid and glass base) */}
          <rect
            x="44"
            y="78"
            width="132"
            height="174"
            rx="16"
            fill="none"
            stroke="var(--color-ink)"
            strokeOpacity="0.24"
            strokeWidth="1.5"
          />

          {/* Minimalist embossed paper label (Le Labo / Aesop artisan editorial typography) */}
          <rect
            x="56"
            y="108"
            width="108"
            height="112"
            rx="4"
            fill="#FAF9F5"
            stroke="var(--color-line-strong)"
            strokeWidth="0.9"
          />
          <rect
            x="60"
            y="112"
            width="100"
            height="104"
            rx="2"
            fill="none"
            stroke="var(--color-line)"
            strokeWidth="0.6"
          />

          <text
            x="110"
            y="124"
            textAnchor="middle"
            fontSize="5.8"
            fontWeight="700"
            letterSpacing="1.6"
            fill="var(--color-muted)"
          >
            FRESH &amp; GO ATELIER
          </text>

          <line x1="68" y1="130" x2="152" y2="130" stroke="var(--color-ink)" strokeOpacity="0.2" strokeWidth="0.7" />

          {/* Embossed paper label cross-fade (220ms SILK_EASE) */}
          <m.g
            key={labelKey}
            initial={{ opacity: 0.45 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: SILK_EASE }}
          >
            <text
              x="110"
              y="151"
              textAnchor="middle"
              fontSize={displayName.length > 18 ? '8.8' : displayName.length > 13 ? '10' : '11.5'}
              fontWeight="800"
              letterSpacing="-0.02em"
              fill="var(--color-ink)"
            >
              {displayName}
            </text>

            <text
              x="110"
              y="167"
              textAnchor="middle"
              fontSize="6.8"
              fontWeight="500"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="var(--color-muted)"
            >
              {subLabel.length > 26 ? `${subLabel.slice(0, 25)}...` : subLabel}
            </text>

            <line x1="68" y1="179" x2="152" y2="179" stroke="var(--color-line)" strokeWidth="0.75" />

            <text
              x="110"
              y="192"
              textAnchor="middle"
              fontSize="6"
              fontWeight="700"
              letterSpacing="1.1"
              fill="var(--color-ink)"
            >
              {CONC_LABEL[concentration]}
            </text>

            <text
              x="110"
              y="204"
              textAnchor="middle"
              fontSize="5.8"
              fontWeight="600"
              letterSpacing="0.9"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="var(--color-muted)"
            >
              {sizeMl} ML / HAND-BLENDED
            </text>
          </m.g>
        </svg>
      </div>
    </div>
  )
}
