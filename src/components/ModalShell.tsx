import { useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { XIcon as X } from '@phosphor-icons/react/dist/csr/X'
import { MODAL_BACKDROP_TRANSITION, MODAL_PANEL_TRANSITION } from '../lib/motion'

interface ModalShellProps {
  open: boolean
  onClose: () => void
  titleId: string
  title: string
  subtitle?: string
  closeLabel?: string
  children: ReactNode
}

export default function ModalShell({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  closeLabel = 'Tutup modal',
  children,
}: ModalShellProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const timer = window.setTimeout(() => {
      panelRef.current?.focus({ preventScroll: true })
    }, 10)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown)
      previousFocusRef.current?.focus?.()
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className="fng-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <m.div
            ref={panelRef}
            tabIndex={-1}
            className="fng-modal-panel outline-none"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={MODAL_PANEL_TRANSITION}
          >
            <div className="auth-modal-head">
              <div>
                <h2 id={titleId}>{title}</h2>
                {subtitle && <p className="text-xs text-muted mt-1">{subtitle}</p>}
              </div>
              <button
                type="button"
                className="fng-modal-close"
                aria-label={closeLabel}
                onClick={onClose}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            {children}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  )
}