import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check'
import { WarningIcon } from '@phosphor-icons/react/dist/csr/Warning'

export type ToastTone = 'success' | 'error'

interface ToastState {
  id: number
  message: string
  tone: ToastTone
}

interface ToastContextValue {
  notify: (message: string, tone?: ToastTone) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

/**
 * Global admin toast. The two live regions stay mounted so screen readers
 * announce changes, and the toast is fixed-position so it never shifts layout.
 */
export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const counter = useRef(0)

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    window.clearTimeout(timer.current)
    counter.current += 1
    setToast({ id: counter.current, message, tone })
    timer.current = window.setTimeout(() => setToast(null), tone === 'error' ? 5200 : 3400)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const value = useMemo(() => ({ notify }), [notify])
  const success = toast?.tone === 'success' ? toast : null
  const error = toast?.tone === 'error' ? toast : null

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className="admin-toast-layer admin-page">
          <div className="admin-toast-region" role="status" aria-live="polite" aria-atomic="true">
            {success && (
              <div className="admin-toast" key={success.id}>
                <CheckIcon size={15} weight="bold" aria-hidden="true" />
                <span>{success.message}</span>
              </div>
            )}
          </div>
          <div className="admin-toast-region" role="alert" aria-live="assertive" aria-atomic="true">
            {error && (
              <div className="admin-toast is-error" key={error.id}>
                <WarningIcon size={15} weight="bold" aria-hidden="true" />
                <span>{error.message}</span>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useAdminToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useAdminToast must be used inside AdminToastProvider')
  return ctx
}
