import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, m } from 'framer-motion'
import { Link } from 'react-router-dom'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown'
import { UserCircleIcon as UserCircle } from '@phosphor-icons/react/dist/csr/UserCircle'
import { ArrowCounterClockwiseIcon as ResetIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { SignOutIcon as SignOut } from '@phosphor-icons/react/dist/csr/SignOut'
import { XIcon as X } from '@phosphor-icons/react/dist/csr/X'
import { useAuth } from '../../store/auth'
import { useStoreData } from '../../store/storeData'
import { formatRupiah } from '../../lib/scentPricing'
import { MODAL_BACKDROP_TRANSITION, SILK_EASE } from '../../lib/motion'
import './auth.css'

const ROLE_LABELS: Record<string, string> = {
  customer: 'Customer',
  creator: 'Top Creator',
  admin: 'Admin',
}

export default function DemoAccountSwitcher() {
  const { currentUser, demoUsers, loginAsDemo, logout, openAuthModal } = useAuth()
  const { resetAllDemoData } = useStoreData()
  const [open, setOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 699px)').matches
      : false,
  )
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(max-width: 699px)')
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    setIsMobile(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)

    if (isMobile) {
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prevOverflow
        document.removeEventListener('keydown', onKeyDown)
      }
    }

    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, isMobile])

  const handleResetDemo = () => {
    if (window.confirm('Reset semua data demo (cart, pesanan, racikan baru, stok & harga note) ke kondisi awal?')) {
      resetAllDemoData()
      setOpen(false)
    }
  }

  const menuContent = (
    <>
      <div className="auth-dropdown-head">
        {currentUser ? (
          <>
            <strong>{currentUser.name}</strong>
            <span>
              {currentUser.handle} / {ROLE_LABELS[currentUser.role] ?? currentUser.role}
            </span>
            <span className="mt-1">
              Creator Credit: <strong>{formatRupiah(currentUser.creatorCredit)}</strong>
            </span>
          </>
        ) : (
          <>
            <strong>Mode Guest</strong>
            <span>Bebas racik &amp; masuk cart. Login saat checkout, publish, atau like.</span>
          </>
        )}
      </div>

      <div className="auth-dropdown-section">
        <span className="auth-dropdown-label">Akses Cepat Akun</span>
        {demoUsers.map((user) => (
          <button
            key={user.id}
            type="button"
            className="auth-demo-btn"
            aria-pressed={currentUser?.id === user.id}
            onClick={() => {
              loginAsDemo(user.id)
              setOpen(false)
            }}
          >
            <div>
              <strong>{user.name}</strong>
              <small>
                {user.handle} / {ROLE_LABELS[user.role] ?? user.role}
              </small>
            </div>
            <span className="auth-credit-pill">
              {user.role === 'admin' ? 'Admin' : formatRupiah(user.creatorCredit)}
            </span>
          </button>
        ))}
      </div>

      <div className="auth-dropdown-links">
        <Link to="/orders" className="auth-dropdown-link" onClick={() => setOpen(false)}>
          Pesanan &amp; Formula Tersimpan
        </Link>
        {currentUser?.role === 'admin' && (
          <Link to="/admin" className="auth-dropdown-link" onClick={() => setOpen(false)}>
            Buka Mini Admin Panel
          </Link>
        )}
        {!currentUser ? (
          <button
            type="button"
            className="auth-dropdown-link"
            onClick={() => {
              setOpen(false)
              openAuthModal()
            }}
          >
            Masuk / Daftar Akun Baru
          </button>
        ) : (
          <button
            type="button"
            className="auth-dropdown-link"
            onClick={() => {
              logout()
              setOpen(false)
            }}
          >
            <span>Keluar ke Mode Guest</span>
            <SignOut size={15} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="auth-dropdown-link is-danger"
          onClick={handleResetDemo}
        >
          <span>Reset Demo Data</span>
          <ResetIcon size={15} aria-hidden="true" />
        </button>
      </div>
    </>
  )

  return (
    <div className="auth-switcher" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="auth-trigger"
        aria-label={currentUser ? `Akun ${currentUser.name}` : 'Pilih akun'}
        aria-expanded={open}
        aria-haspopup={isMobile ? 'dialog' : 'menu'}
        onClick={() => setOpen((v) => !v)}
      >
        {currentUser ? (
          <>
            <span className="auth-avatar" aria-hidden="true">
              {currentUser.name.charAt(0).toUpperCase()}
            </span>
            <span className="auth-trigger-name hidden sm:inline">
              {currentUser.name.split(' ')[0]}
            </span>
            {currentUser.creatorCredit > 0 && (
              <span className="auth-credit-pill hidden md:inline-flex">
                {formatRupiah(currentUser.creatorCredit)}
              </span>
            )}
          </>
        ) : (
          <>
            <span className="auth-avatar auth-avatar-guest" aria-hidden="true">
              <UserCircle size={22} />
            </span>
            <span className="hidden sm:inline">Guest / Demo</span>
          </>
        )}
        <CaretDown size={14} aria-hidden="true" />
      </button>

      {!isMobile && (
        <AnimatePresence>
          {open && (
            <m.div
              className="auth-dropdown"
              role="menu"
              aria-label="Menu akun dan akses cepat"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: SILK_EASE }}
            >
              {menuContent}
            </m.div>
          )}
        </AnimatePresence>
      )}

      {isMobile &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <m.div
                className="auth-sheet-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={MODAL_BACKDROP_TRANSITION}
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    setOpen(false)
                    triggerRef.current?.focus()
                  }
                }}
              >
                <m.div
                  className="auth-sheet-panel"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Menu akun"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ duration: 0.26, ease: SILK_EASE }}
                >
                  <div className="auth-sheet-handle" aria-hidden="true" />
                  <div className="auth-sheet-bar">
                    <h2>Akun</h2>
                    <button
                      type="button"
                      className="fng-modal-close"
                      aria-label="Tutup menu akun"
                      onClick={() => {
                        setOpen(false)
                        triggerRef.current?.focus()
                      }}
                    >
                      <X size={20} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="auth-sheet-body">{menuContent}</div>
                </m.div>
              </m.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  )
}
