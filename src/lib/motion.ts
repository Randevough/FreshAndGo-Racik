import type { Transition, Variants } from 'framer-motion'

export const SILK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/** Weighted silk glide for 8px Carbon sliding pills (zero bounce) */
export const SPRING_SILK_PILL: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 34,
  mass: 0.85,
}

/** Viscous, weighted fluid morph for Bottle liquid & Pyramid tiers */
export const SPRING_LUXURY_MORPH: Transition = {
  type: 'spring',
  stiffness: 210,
  damping: 26,
  mass: 1.0,
}

/** Crisp tactile pop for Cart badge & Like ring pulse */
export const SPRING_TACTILE_POP: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 24,
}

/** Editorial route veil cross-fade */
export const ROUTE_VARIANTS: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: SILK_EASE } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.16, ease: SILK_EASE } },
}

/** Masked editorial headline reveal (releases clipPath after reveal so descenders never clip) */
export const MASK_REVEAL: Variants = {
  initial: { opacity: 0, y: 18, clipPath: 'inset(0 0 100% 0)' },
  animate: {
    opacity: 1,
    y: 0,
    clipPath: 'inset(0 0 0% 0)',
    transition: { duration: 0.52, ease: SILK_EASE },
    transitionEnd: { clipPath: 'none' },
  },
}

export const MODAL_BACKDROP_TRANSITION: Transition = {
  duration: 0.2,
  ease: SILK_EASE,
}

export const MODAL_PANEL_TRANSITION: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 34,
  mass: 0.85,
}

/** Backwards-compatible aliases */
export const MICRO_EASE = SILK_EASE
export const SPRING_PILL = SPRING_SILK_PILL
export const SPRING_MORPH = SPRING_LUXURY_MORPH
export const SPRING_POP = SPRING_TACTILE_POP
