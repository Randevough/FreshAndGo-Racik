import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown'
import { UserCircleIcon as UserCircle } from '@phosphor-icons/react/dist/csr/UserCircle'
import { ArrowCounterClockwiseIcon as ResetIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { SignOutIcon as SignOut } from '@phosphor-icons/react/dist/csr/SignOut'
import { useAuth } from '../../store/auth'
import { useStoreData } from '../../store/storeData'
import { formatRupiah } from '../../lib/scentPricing'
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
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const handleResetDemo = () => {
    if (window.confirm('Reset semua data demo (cart, pesanan, racikan baru, stok & harga note) ke kondisi awal?')) {
      resetAllDemoData()
      setOpen(false)
    }
  }

  return (
    <div className="auth-switcher" ref={containerRef}>
      <button
        type="button"
        className="auth-trigger"
        aria-expanded={open}
        aria-haspopup="menu"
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
            <UserCircle size={20} aria-hidden="true" />
            <span className="hidden sm:inline">Guest / Demo</span>
          </>
        )}
        <CaretDown size={14} aria-hidden="true" />
      </button>

      {open && (
        <div className="auth-dropdown" role="menu" aria-label="Menu akun dan demo switcher">
          <div className="auth-dropdown-head">
            {currentUser ? (
              <>
                <strong>{currentUser.name}</strong>
                <span>
                  {currentUser.handle} · {ROLE_LABELS[currentUser.role] ?? currentUser.role}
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
            <span className="auth-dropdown-label">Switch Demo Account (1-Klik)</span>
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
                    {user.handle} · {ROLE_LABELS[user.role] ?? user.role}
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
        </div>
      )}
    </div>
  )
}
