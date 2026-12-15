import type { Transition } from 'framer-motion'

export const SPRING_PILL: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.8,
}

export const SPRING_MORPH: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 26,
  mass: 0.9,
}

export const SPRING_POP: Transition = {
  type: 'spring',
  stiffness: 500,
  damping: 20,
}

export const MICRO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const MODAL_BACKDROP_TRANSITION: Transition = {
  duration: 0.2,
  ease: MICRO_EASE,
}

export const MODAL_PANEL_TRANSITION: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 30,
  mass: 0.85,
}