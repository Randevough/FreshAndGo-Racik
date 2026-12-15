import { useState, type FormEvent } from 'react'
import { SparkleIcon as Sparkle } from '@phosphor-icons/react/dist/csr/Sparkle'
import { useAuth } from '../../store/auth'
import { formatRupiah } from '../../lib/scentPricing'
import { Button, Field } from '../ui'
import ModalShell from '../ModalShell'
import './auth.css'

const ROLE_LABELS: Record<string, string> = {
  customer: 'Customer',
  creator: 'Top Creator',
  admin: 'Admin Lab',
}

export default function AuthModal() {
  const {
    authModalOpen,
    authModalReason,
    closeAuthModal,
    demoUsers,
    loginAsDemo,
    loginWithEmail,
    registerUser,
  } = useAuth()

  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleLogin = (e: FormEvent) => {
    e.preventDefault()
    const res = loginWithEmail(email)
    if (!res.ok) setError(res.error ?? 'Gagal masuk.')
    else setError(null)
  }

  const handleRegister = (e: FormEvent) => {
    e.preventDefault()
    const res = registerUser({ name, email, handle, password })
    if (!res.ok) setError(res.error ?? 'Gagal mendaftar.')
    else {
      setError(null)
      setName('')
      setEmail('')
      setHandle('')
      setPassword('')
    }
  }

  return (
    <ModalShell
      open={authModalOpen}
      onClose={closeAuthModal}
      titleId="auth-modal-title"
      title="Masuk ke Fresh & Go"
      subtitle="Simpan formula, publish racikan, dan gunakan Creator Credit."
      closeLabel="Tutup modal login"
    >
      {authModalReason && <div className="auth-modal-reason">{authModalReason}</div>}

      <div className="auth-dropdown-section">
        <span className="auth-dropdown-label">
          <Sparkle size={12} className="inline mr-1" aria-hidden="true" />
          1-Click Demo Account Switcher
        </span>
        {demoUsers.map((user) => (
          <button
            key={user.id}
            type="button"
            className="auth-demo-btn"
            onClick={() => loginAsDemo(user.id)}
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

      <div className="auth-divider">atau gunakan email</div>

      <div className="auth-tabs" role="tablist" aria-label="Mode autentikasi">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'login'}
          onClick={() => {
            setTab('login')
            setError(null)
          }}
        >
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'register'}
          onClick={() => {
            setTab('register')
            setError(null)
          }}
        >
          Daftar Baru
        </button>
      </div>

      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}

      {tab === 'login' ? (
        <form className="auth-form" onSubmit={handleLogin}>
          <Field
            id="auth-login-email"
            label="Email"
            type="email"
            required
            placeholder="customer@freshandgo.id"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            id="auth-login-password"
            label="Password"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit">Masuk sekarang</Button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleRegister}>
          <Field
            id="auth-reg-name"
            label="Nama lengkap"
            required
            placeholder="Contoh: Sinta Rahma"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Field
            id="auth-reg-handle"
            label="Creator Handle"
            required
            placeholder="contoh: sinta.scents"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
          />
          <Field
            id="auth-reg-email"
            label="Email"
            type="email"
            required
            placeholder="sinta@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            id="auth-reg-password"
            label="Password"
            type="password"
            required
            placeholder="Minimal 4 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit">Buat akun &amp; masuk</Button>
        </form>
      )}
    </ModalShell>
  )
}