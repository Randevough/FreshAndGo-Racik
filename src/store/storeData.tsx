import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { PRODUCTS } from '../data/products'
import {
  SEED_COMMUNITY_BLENDS,
  SEED_NOTES,
  SEED_ORDERS,
  SEED_PROMO_CODES,
} from '../data/seed'
import {
  ensureSeedStorage,
  readStorage,
  resetDemoData,
  STORAGE_KEYS,
  writeStorage,
} from '../lib/storage'
import type {
  CommunityBlend,
  Order,
  OrderStatus,
  PerfumeNote,
  Product,
  PromoCode,
} from '../types'

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'Paid',
  'Mixing in Lab',
  'Quality Check',
  'Shipped',
  'Delivered',
]

interface StoreDataContextValue {
  products: Product[]
  notes: PerfumeNote[]
  communityBlends: CommunityBlend[]
  orders: Order[]
  promoCodes: PromoCode[]
  updateNote: (noteId: string, patch: Partial<Pick<PerfumeNote, 'inStock' | 'pricePerMl'>>) => void
  addCommunityBlend: (blend: CommunityBlend) => void
  toggleLikeBlend: (blendId: string, userId: string) => void
  incrementBlendPurchases: (counts: Record<string, number>) => void
  addOrder: (order: Order) => void
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  advanceOrderStatus: (orderId: string) => void
  togglePromoActive: (code: string) => void
  addPromoCode: (promo: PromoCode) => { ok: boolean; error?: string }
  resetAllDemoData: () => void
}

const StoreDataContext = createContext<StoreDataContextValue | null>(null)

function hydrateNotes(stored: PerfumeNote[]): PerfumeNote[] {
  const byId = new Map(stored.map((n) => [n.id, n]))
  return SEED_NOTES.map((seed) => {
    const existing = byId.get(seed.id)
    if (!existing) return structuredClone(seed)
    return {
      ...seed,
      inStock: existing.inStock,
      pricePerMl: existing.pricePerMl,
    }
  })
}

function hydratePromoCodes(stored: PromoCode[]): PromoCode[] {
  const byCode = new Map(stored.map((p) => [p.code.toUpperCase(), p]))
  const merged = SEED_PROMO_CODES.map((seed) => {
    const existing = byCode.get(seed.code.toUpperCase())
    if (!existing) return structuredClone(seed)
    return {
      ...seed,
      active: existing.active,
    }
  })
  const seedCodes = new Set(SEED_PROMO_CODES.map((p) => p.code.toUpperCase()))
  const custom = stored.filter((p) => !seedCodes.has(p.code.toUpperCase()))
  return [...merged, ...custom]
}

export function StoreDataProvider({ children }: { children: ReactNode }) {
  ensureSeedStorage()

  const [products] = useState<Product[]>(PRODUCTS)
  const [notes, setNotes] = useState<PerfumeNote[]>(() =>
    hydrateNotes(readStorage<PerfumeNote[]>(STORAGE_KEYS.notes, SEED_NOTES)),
  )
  const [communityBlends, setCommunityBlends] = useState<CommunityBlend[]>(() =>
    readStorage<CommunityBlend[]>(STORAGE_KEYS.communityBlends, SEED_COMMUNITY_BLENDS),
  )
  const [orders, setOrders] = useState<Order[]>(() =>
    readStorage<Order[]>(STORAGE_KEYS.orders, SEED_ORDERS),
  )
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(() =>
    hydratePromoCodes(readStorage<PromoCode[]>(STORAGE_KEYS.promoCodes, SEED_PROMO_CODES)),
  )

  useEffect(() => {
    writeStorage(STORAGE_KEYS.notes, notes)
  }, [notes])

  useEffect(() => {
    writeStorage(STORAGE_KEYS.communityBlends, communityBlends)
  }, [communityBlends])

  useEffect(() => {
    writeStorage(STORAGE_KEYS.orders, orders)
  }, [orders])

  useEffect(() => {
    writeStorage(STORAGE_KEYS.promoCodes, promoCodes)
  }, [promoCodes])

  const updateNote = useCallback(
    (noteId: string, patch: Partial<Pick<PerfumeNote, 'inStock' | 'pricePerMl'>>) => {
      setNotes((prev) =>
        prev.map((note) => (note.id === noteId ? { ...note, ...patch } : note)),
      )
    },
    [],
  )

  const addCommunityBlend = useCallback((blend: CommunityBlend) => {
    setCommunityBlends((prev) => [blend, ...prev])
  }, [])

  const toggleLikeBlend = useCallback((blendId: string, userId: string) => {
    setCommunityBlends((prev) =>
      prev.map((blend) => {
        if (blend.id !== blendId) return blend
        const alreadyLiked = blend.likedBy.includes(userId)
        return {
          ...blend,
          likes: Math.max(0, blend.likes + (alreadyLiked ? -1 : 1)),
          likedBy: alreadyLiked
            ? blend.likedBy.filter((id) => id !== userId)
            : [...blend.likedBy, userId],
        }
      }),
    )
  }, [])

  const incrementBlendPurchases = useCallback((counts: Record<string, number>) => {
    setCommunityBlends((prev) =>
      prev.map((blend) => {
        const add = counts[blend.id]
        return add ? { ...blend, purchaseCount: blend.purchaseCount + add } : blend
      }),
    )
  }, [])

  const addOrder = useCallback((order: Order) => {
    setOrders((prev) => [order, ...prev])
  }, [])

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => (order.orderId === orderId ? { ...order, status } : order)),
    )
  }, [])

  const advanceOrderStatus = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.orderId !== orderId) return order
        const idx = ORDER_STATUS_FLOW.indexOf(order.status)
        if (idx === -1 || idx >= ORDER_STATUS_FLOW.length - 1) return order
        return { ...order, status: ORDER_STATUS_FLOW[idx + 1] }
      }),
    )
  }, [])

  const togglePromoActive = useCallback((code: string) => {
    setPromoCodes((prev) =>
      prev.map((p) => (p.code === code ? { ...p, active: !p.active } : p)),
    )
  }, [])

  const addPromoCode = useCallback(
    (promo: PromoCode) => {
      const normalized = promo.code.trim().toUpperCase()
      if (!normalized || promoCodes.some((p) => p.code.toUpperCase() === normalized)) {
        return { ok: false, error: 'Kode promo kosong atau sudah ada.' }
      }
      setPromoCodes((prev) => [{ ...promo, code: normalized }, ...prev])
      return { ok: true }
    },
    [promoCodes],
  )

  const resetAllDemoData = useCallback(() => {
    const fresh = resetDemoData()
    setNotes(fresh.notes)
    setCommunityBlends(fresh.communityBlends)
    setOrders(fresh.orders)
    setPromoCodes(fresh.promoCodes)
    window.dispatchEvent(new CustomEvent('fng:demo-reset'))
  }, [])

  const value = useMemo<StoreDataContextValue>(
    () => ({
      products,
      notes,
      communityBlends,
      orders,
      promoCodes,
      updateNote,
      addCommunityBlend,
      toggleLikeBlend,
      incrementBlendPurchases,
      addOrder,
      updateOrderStatus,
      advanceOrderStatus,
      togglePromoActive,
      addPromoCode,
      resetAllDemoData,
    }),
    [
      products,
      notes,
      communityBlends,
      orders,
      promoCodes,
      updateNote,
      addCommunityBlend,
      toggleLikeBlend,
      incrementBlendPurchases,
      addOrder,
      updateOrderStatus,
      advanceOrderStatus,
      togglePromoActive,
      addPromoCode,
      resetAllDemoData,
    ],
  )

  return <StoreDataContext.Provider value={value}>{children}</StoreDataContext.Provider>
}

export function useStoreData(): StoreDataContextValue {
  const ctx = useContext(StoreDataContext)
  if (!ctx) throw new Error('useStoreData must be used inside StoreDataProvider')
  return ctx
}
