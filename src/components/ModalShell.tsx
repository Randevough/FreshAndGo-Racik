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
  size?: 'default' | 'payment' | 'wide'
  disableClose?: boolean
  headerLeading?: ReactNode
  headerBadge?: ReactNode
  footer?: ReactNode
  bodyKey?: string | number
  children: ReactNode
}

export default function ModalShell({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  closeLabel = 'Tutup modal',
  size = 'default',
  disableClose = false,
  headerLeading,
  headerBadge,
  footer,
  bodyKey,
  children,
}: ModalShellProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disableClose) onClose()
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
  }, [open, onClose, disableClose])

  useEffect(() => {
    if (!open || bodyKey === undefined) return
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [open, bodyKey])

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
            if (e.target === e.currentTarget && !disableClose) onClose()
          }}
        >
          <m.div
            ref={panelRef}
            tabIndex={-1}
            className={`fng-modal-panel outline-none${size === 'wide' ? ' is-wide' : size === 'payment' ? ' is-payment' : ''}`}
            initial={{ opacity: 0, scale: 0.97, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={MODAL_PANEL_TRANSITION}
          >
            <div className="fng-modal-head">
              <div className="fng-modal-head-main">
                {headerLeading && <div className="fng-modal-head-leading">{headerLeading}</div>}
                <div className="min-w-0">
                  <div className="fng-modal-title-row">
                    <h2 id={titleId} className="fng-modal-title">{title}</h2>
                    {headerBadge}
                  </div>
                  {subtitle && <p className="fng-modal-subtitle">{subtitle}</p>}
                </div>
              </div>
              <button
                type="button"
                className="fng-modal-close"
                aria-label={closeLabel}
                disabled={disableClose}
                onClick={onClose}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <div ref={bodyRef} className="fng-modal-body">
              {children}
            </div>
            {footer && <div className="fng-modal-footer">{footer}</div>}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  )
}