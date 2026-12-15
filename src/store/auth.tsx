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
import { SEED_USERS } from '../data/seed'
import {
  ensureSeedStorage,
  readStorage,
  STORAGE_KEYS,
  writeStorage,
} from '../lib/storage'
import type { DemoUser, SavedCustomFormula } from '../types'

interface RegisterInput {
  name: string
  email: string
  handle: string
  password: string
}

interface AuthContextValue {
  users: DemoUser[]
  demoUsers: DemoUser[]
  currentUser: DemoUser | null
  authModalOpen: boolean
  authModalReason: string | null
  openAuthModal: (reason?: string, onSuccess?: () => void) => void
  closeAuthModal: () => void
  loginAsDemo: (userId: string) => void
  loginWithEmail: (email: string) => { ok: boolean; error?: string }
  registerUser: (input: RegisterInput) => { ok: boolean; error?: string }
  logout: () => void
  adjustUserCredit: (userId: string, delta: number) => void
  saveCustomFormula: (formula: SavedCustomFormula) => void
  toggleSavedFormulaId: (blendId: string) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  ensureSeedStorage()

  const [users, setUsers] = useState<DemoUser[]>(() =>
    readStorage<DemoUser[]>(STORAGE_KEYS.users, SEED_USERS),
  )
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.currentUser, null),
  )
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalReason, setAuthModalReason] = useState<string | null>(null)
  const pendingActionRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    writeStorage(STORAGE_KEYS.users, users)
  }, [users])

  useEffect(() => {
    writeStorage(STORAGE_KEYS.currentUser, currentUserId)
  }, [currentUserId])

  useEffect(() => {
    const onReset = () => {
      const freshUsers = readStorage<DemoUser[]>(STORAGE_KEYS.users, SEED_USERS)
      setUsers(freshUsers)
      setCurrentUserId(null)
    }
    window.addEventListener('fng:demo-reset', onReset)
    return () => window.removeEventListener('fng:demo-reset', onReset)
  }, [])

  const currentUser = useMemo(
    () => (currentUserId ? users.find((u) => u.id === currentUserId) ?? null : null),
    [users, currentUserId],
  )

  const demoUsers = useMemo(() => users.filter((u) => u.isDemoAccount), [users])

  const completeAuth = useCallback((userId: string) => {
    setCurrentUserId(userId)
    setAuthModalOpen(false)
    setAuthModalReason(null)
    const cb = pendingActionRef.current
    pendingActionRef.current = null
    if (cb) {
      queueMicrotask(cb)
    }
  }, [])

  const openAuthModal = useCallback((reason?: string, onSuccess?: () => void) => {
    setAuthModalReason(reason ?? null)
    pendingActionRef.current = onSuccess ?? null
    setAuthModalOpen(true)
  }, [])

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false)
    setAuthModalReason(null)
    pendingActionRef.current = null
  }, [])

  const loginAsDemo = useCallback(
    (userId: string) => {
      const exists = users.some((u) => u.id === userId)
      if (!exists) return
      completeAuth(userId)
    },
    [users, completeAuth],
  )

  const loginWithEmail = useCallback(
    (email: string) => {
      const normalized = email.trim().toLowerCase()
      const found = users.find((u) => u.email.toLowerCase() === normalized)
      if (!found) {
        return {
          ok: false,
          error: 'Email belum terdaftar. Gunakan akun demo 1-klik atau daftar akun baru.',
        }
      }
      completeAuth(found.id)
      return { ok: true }
    },
    [users, completeAuth],
  )

  const registerUser = useCallback(
    (input: RegisterInput) => {
      const name = input.name.trim()
      const email = input.email.trim().toLowerCase()
      const rawHandle = input.handle.trim().replace(/^@+/, '').toLowerCase()
      if (!name || !email || !rawHandle || !input.password.trim()) {
        return { ok: false, error: 'Lengkapi semua data pendaftaran terlebih dahulu.' }
      }
      if (users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, error: 'Email sudah digunakan akun lain.' }
      }
      const handle = `@${rawHandle.replace(/[^a-z0-9._-]/g, '')}`
      if (handle.length < 3) {
        return { ok: false, error: 'Handle minimal 2 karakter huruf/angka.' }
      }
      const newUser: DemoUser = {
        id: `user-${Date.now()}`,
        name,
        handle,
        email,
        role: 'customer',
        creatorCredit: 0,
        savedFormulaIds: [],
        savedFormulas: [],
        isDemoAccount: false,
        password: input.password,
      }
      setUsers((prev) => [...prev, newUser])
      completeAuth(newUser.id)
      return { ok: true }
    },
    [users, completeAuth],
  )

  const logout = useCallback(() => {
    setCurrentUserId(null)
  }, [])

  const adjustUserCredit = useCallback((userId: string, delta: number) => {
    if (!delta) return
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, creatorCredit: Math.max(0, Math.round(u.creatorCredit + delta)) }
          : u,
      ),
    )
  }, [])

  const saveCustomFormula = useCallback(
    (formula: SavedCustomFormula) => {
      if (!currentUserId) return
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== currentUserId) return u
          const existing = u.savedFormulas ?? []
          return { ...u, savedFormulas: [formula, ...existing] }
        }),
      )
    },
    [currentUserId],
  )

  const toggleSavedFormulaId = useCallback(
    (blendId: string) => {
      if (!currentUserId) return
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== currentUserId) return u
          const exists = u.savedFormulaIds.includes(blendId)
          return {
            ...u,
            savedFormulaIds: exists
              ? u.savedFormulaIds.filter((id) => id !== blendId)
              : [blendId, ...u.savedFormulaIds],
          }
        }),
      )
    },
    [currentUserId],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      users,
      demoUsers,
      currentUser,
      authModalOpen,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      loginAsDemo,
      loginWithEmail,
      registerUser,
      logout,
      adjustUserCredit,
      saveCustomFormula,
      toggleSavedFormulaId,
    }),
    [
      users,
      demoUsers,
      currentUser,
      authModalOpen,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      loginAsDemo,
      loginWithEmail,
      registerUser,
      logout,
      adjustUserCredit,
      saveCustomFormula,
      toggleSavedFormulaId,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
