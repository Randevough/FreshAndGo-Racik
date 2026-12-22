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
  PRICING_CONFIG,
  SEED_COMMUNITY_BLENDS,
  SEED_NOTES,
  SEED_ORDERS,
  SEED_PROMO_CODES,
  SHIPPING_OPTIONS,
} from '../data/seed'
import {
  hydrateBottleSizes,
  hydrateCommunityBlends,
  hydrateNotes,
  hydrateOrders,
  hydrateProducts,
  hydratePromoCodes,
  hydrateShippingOptions,
  hydrateStorefront,
} from '../lib/hydrate'
import { getDomainSeed, type ResetDomain } from '../lib/domainReset'
import { ORDER_STATUS_FLOW, getNextOrderStatus } from '../lib/orderStatus'
import type { SnapshotData } from '../lib/snapshot'
import { slugify, uniqueId } from '../lib/slug'
import { DEFAULT_STOREFRONT } from '../lib/storefront'
import {
  ensureSeedStorage,
  readStorage,
  resetDemoData,
  STORAGE_KEYS,
  writeStorage,
} from '../lib/storage'
import type {
  BottleSizeConfig,
  BottleSizeMl,
  CommunityBlend,
  Order,
  OrderStatus,
  PerfumeNote,
  Product,
  PromoCode,
  ShippingOption,
  StorefrontSettings,
} from '../types'

export { ORDER_STATUS_FLOW }

/** Fields an admin may change on a promo. The code is the identifier and stays fixed. */
export type PromoPatch = Partial<Omit<PromoCode, 'code'>>
export type ProductPatch = Partial<Omit<Product, 'id'>>
export type NotePatch = Partial<Omit<PerfumeNote, 'id'>>
export type ShippingPatch = Partial<Omit<ShippingOption, 'id'>>
export type ProductDraft = Omit<Product, 'id' | 'slug' | 'createdAt'>
export type NoteDraft = Omit<PerfumeNote, 'id'>
export type ShippingDraft = Omit<ShippingOption, 'id'>

interface StoreDataContextValue {
  products: Product[]
  notes: PerfumeNote[]
  /** Every recipe, including hidden ones. Use `visibleBlends` for public surfaces. */
  communityBlends: CommunityBlend[]
  visibleBlends: CommunityBlend[]
  orders: Order[]
  promoCodes: PromoCode[]
  bottleSizes: BottleSizeConfig[]
  shippingOptions: ShippingOption[]
  /** Couriers shown in Checkout: active and not archived. */
  activeShippingOptions: ShippingOption[]
  storefront: StorefrontSettings

  addProduct: (draft: ProductDraft) => Product
  updateProduct: (id: string, patch: ProductPatch) => void
  archiveProduct: (id: string) => void
  restoreProduct: (id: string) => void
  deleteProduct: (id: string) => void

  addNote: (draft: NoteDraft) => PerfumeNote
  updateNote: (noteId: string, patch: NotePatch) => void
  archiveNote: (noteId: string) => void
  restoreNote: (noteId: string) => void
  deleteNote: (noteId: string) => void
  updateBottleBasePrice: (sizeMl: BottleSizeMl, basePrice: number) => void

  addShippingOption: (draft: ShippingDraft) => ShippingOption
  updateShippingOption: (id: string, patch: ShippingPatch) => void
  archiveShippingOption: (id: string) => void
  restoreShippingOption: (id: string) => void
  deleteShippingOption: (id: string) => void

  updateStorefront: (next: StorefrontSettings) => void

  addCommunityBlend: (blend: CommunityBlend) => void
  toggleLikeBlend: (blendId: string, userId: string) => void
  incrementBlendPurchases: (counts: Record<string, number>) => void
  setBlendHidden: (blendId: string, hidden: boolean) => void
  setBlendFeatured: (blendId: string, featured: boolean) => void
  deleteCommunityBlend: (blendId: string) => void

  addOrder: (order: Order) => void
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  advanceOrderStatus: (orderId: string) => void
  confirmOrderReceived: (orderId: string) => void

  togglePromoActive: (code: string) => void
  addPromoCode: (promo: PromoCode) => { ok: boolean; error?: string }
  updatePromoCode: (code: string, patch: PromoPatch) => void
  archivePromoCode: (code: string) => void
  restorePromoCode: (code: string) => void
  deletePromoCode: (code: string) => void
  /** Restores one admin domain to its seed data. Orders and accounts are untouched. */
  resetDomain: (domain: ResetDomain) => void
  /** Replaces every domain present in a validated import. */
  applySnapshot: (data: Partial<SnapshotData>) => void
  resetAllDemoData: () => void
}

const StoreDataContext = createContext<StoreDataContextValue | null>(null)

export function StoreDataProvider({ children }: { children: ReactNode }) {
  ensureSeedStorage()

  const [products, setProducts] = useState<Product[]>(() =>
    hydrateProducts(readStorage<unknown>(STORAGE_KEYS.products, PRODUCTS)),
  )
  const [notes, setNotes] = useState<PerfumeNote[]>(() =>
    hydrateNotes(readStorage<unknown>(STORAGE_KEYS.notes, SEED_NOTES)),
  )
  const [communityBlends, setCommunityBlends] = useState<CommunityBlend[]>(() =>
    hydrateCommunityBlends(readStorage<unknown>(STORAGE_KEYS.communityBlends, SEED_COMMUNITY_BLENDS)),
  )
  const [orders, setOrders] = useState<Order[]>(() =>
    hydrateOrders(readStorage<unknown>(STORAGE_KEYS.orders, SEED_ORDERS), SEED_ORDERS),
  )
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(() =>
    hydratePromoCodes(readStorage<unknown>(STORAGE_KEYS.promoCodes, SEED_PROMO_CODES)),
  )
  const [bottleSizes, setBottleSizes] = useState<BottleSizeConfig[]>(() =>
    hydrateBottleSizes(readStorage<unknown>(STORAGE_KEYS.bottleSizes, PRICING_CONFIG.bottleSizes)),
  )
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>(() =>
    hydrateShippingOptions(readStorage<unknown>(STORAGE_KEYS.shippingOptions, SHIPPING_OPTIONS)),
  )
  const [storefront, setStorefront] = useState<StorefrontSettings>(() =>
    hydrateStorefront(readStorage<unknown>(STORAGE_KEYS.storefront, DEFAULT_STOREFRONT)),
  )

  useEffect(() => void writeStorage(STORAGE_KEYS.products, products), [products])
  useEffect(() => void writeStorage(STORAGE_KEYS.notes, notes), [notes])
  useEffect(() => void writeStorage(STORAGE_KEYS.communityBlends, communityBlends), [communityBlends])
  useEffect(() => void writeStorage(STORAGE_KEYS.orders, orders), [orders])
  useEffect(() => void writeStorage(STORAGE_KEYS.promoCodes, promoCodes), [promoCodes])
  useEffect(() => void writeStorage(STORAGE_KEYS.bottleSizes, bottleSizes), [bottleSizes])
  useEffect(() => void writeStorage(STORAGE_KEYS.shippingOptions, shippingOptions), [shippingOptions])
  useEffect(() => void writeStorage(STORAGE_KEYS.storefront, storefront), [storefront])

  const visibleBlends = useMemo(() => communityBlends.filter((b) => !b.hidden), [communityBlends])
  const activeShippingOptions = useMemo(
    () => shippingOptions.filter((s) => s.active !== false && !s.archived),
    [shippingOptions],
  )

  // ---- Products
  const addProduct = useCallback(
    (draft: ProductDraft): Product => {
      const id = uniqueId(slugify(draft.name) || 'parfum', [
        ...products.map((p) => p.id),
        ...products.map((p) => p.slug),
      ])
      const created: Product = {
        ...draft,
        id,
        slug: id,
        createdAt: new Date().toISOString(),
        archived: false,
      }
      setProducts((prev) => [created, ...prev])
      return created
    },
    [products],
  )

  const updateProduct = useCallback((id: string, patch: ProductPatch) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p
        const next = { ...p, ...patch }
        return next.archived ? { ...next, published: false } : next
      }),
    )
  }, [])

  const archiveProduct = useCallback((id: string) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, archived: true, published: false } : p)),
    )
  }, [])

  const restoreProduct = useCallback((id: string) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, archived: false } : p)))
  }, [])

  const deleteProduct = useCallback((id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id))
  }, [])

  // ---- Notes and base bottle pricing
  const addNote = useCallback(
    (draft: NoteDraft): PerfumeNote => {
      const id = uniqueId(`note-${slugify(draft.name) || 'bibit'}`, notes.map((n) => n.id))
      const created: PerfumeNote = { ...draft, id, archived: false }
      setNotes((prev) => [...prev, created])
      return created
    },
    [notes],
  )

  const updateNote = useCallback((noteId: string, patch: NotePatch) => {
    setNotes((prev) => prev.map((note) => (note.id === noteId ? { ...note, ...patch } : note)))
  }, [])

  const archiveNote = useCallback((noteId: string) => {
    setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, archived: true } : n)))
  }, [])

  const restoreNote = useCallback((noteId: string) => {
    setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, archived: false } : n)))
  }, [])

  const deleteNote = useCallback((noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId))
  }, [])

  const updateBottleBasePrice = useCallback((sizeMl: BottleSizeMl, basePrice: number) => {
    setBottleSizes((prev) => prev.map((b) => (b.sizeMl === sizeMl ? { ...b, basePrice } : b)))
  }, [])

  // ---- Shipping
  const addShippingOption = useCallback(
    (draft: ShippingDraft): ShippingOption => {
      const id = uniqueId(slugify(draft.courier) || 'kurir', shippingOptions.map((s) => s.id))
      const created: ShippingOption = { ...draft, id, archived: false }
      setShippingOptions((prev) => [...prev, created])
      return created
    },
    [shippingOptions],
  )

  const updateShippingOption = useCallback((id: string, patch: ShippingPatch) => {
    setShippingOptions((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s
        const next = { ...s, ...patch }
        return next.archived ? { ...next, active: false } : next
      }),
    )
  }, [])

  const archiveShippingOption = useCallback((id: string) => {
    setShippingOptions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, archived: true, active: false } : s)),
    )
  }, [])

  const restoreShippingOption = useCallback((id: string) => {
    setShippingOptions((prev) => prev.map((s) => (s.id === id ? { ...s, archived: false } : s)))
  }, [])

  const deleteShippingOption = useCallback((id: string) => {
    setShippingOptions((prev) => prev.filter((s) => s.id !== id))
  }, [])

  const updateStorefront = useCallback((next: StorefrontSettings) => setStorefront(next), [])

  // ---- Community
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

  const setBlendHidden = useCallback((blendId: string, hidden: boolean) => {
    setCommunityBlends((prev) => prev.map((b) => (b.id === blendId ? { ...b, hidden } : b)))
  }, [])

  const setBlendFeatured = useCallback((blendId: string, featured: boolean) => {
    setCommunityBlends((prev) => prev.map((b) => (b.id === blendId ? { ...b, featured } : b)))
  }, [])

  const deleteCommunityBlend = useCallback((blendId: string) => {
    setCommunityBlends((prev) => prev.filter((b) => b.id !== blendId))
  }, [])

  // ---- Orders
  const addOrder = useCallback((order: Order) => {
    setOrders((prev) => [order, ...prev])
  }, [])

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.orderId !== orderId) return order
        if (status === 'Delivered') {
          return {
            ...order,
            status,
            receivedAt: order.receivedAt ?? new Date().toISOString(),
            receivedBy: order.receivedBy ?? 'admin',
          }
        }
        const { receivedAt: _at, receivedBy: _by, ...rest } = order
        return { ...rest, status }
      }),
    )
  }, [])

  const advanceOrderStatus = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.orderId !== orderId) return order
        const next = getNextOrderStatus(order.status)
        if (!next) return order
        if (next === 'Delivered') {
          return {
            ...order,
            status: next,
            receivedAt: order.receivedAt ?? new Date().toISOString(),
            receivedBy: order.receivedBy ?? 'admin',
          }
        }
        return { ...order, status: next }
      }),
    )
  }, [])

  const confirmOrderReceived = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.orderId !== orderId || order.status !== 'Shipped') return order
        return {
          ...order,
          status: 'Delivered',
          receivedAt: new Date().toISOString(),
          receivedBy: 'customer',
        }
      }),
    )
  }, [])

  // ---- Promos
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
      const incoming: PromoCode = { ...promo, code: normalized }
      setPromoCodes((prev) => [
        incoming,
        ...(incoming.showInBanner ? prev.map((p) => ({ ...p, showInBanner: false })) : prev),
      ])
      return { ok: true }
    },
    [promoCodes],
  )

  const updatePromoCode = useCallback((code: string, patch: PromoPatch) => {
    setPromoCodes((prev) =>
      prev.map((p) => {
        if (p.code === code) {
          const next = { ...p, ...patch }
          return next.archived ? { ...next, active: false } : next
        }
        // Only one promo can own the banner slot.
        return patch.showInBanner ? { ...p, showInBanner: false } : p
      }),
    )
  }, [])

  const archivePromoCode = useCallback((code: string) => {
    setPromoCodes((prev) =>
      prev.map((p) =>
        p.code === code ? { ...p, archived: true, active: false, showInBanner: false } : p,
      ),
    )
  }, [])

  const restorePromoCode = useCallback((code: string) => {
    setPromoCodes((prev) => prev.map((p) => (p.code === code ? { ...p, archived: false } : p)))
  }, [])

  const deletePromoCode = useCallback((code: string) => {
    setPromoCodes((prev) => prev.filter((p) => p.code !== code))
  }, [])

  const applySnapshot = useCallback((data: Partial<SnapshotData>) => {
    if (data.products) setProducts(data.products)
    if (data.notes) setNotes(data.notes)
    if (data.bottleSizes) setBottleSizes(data.bottleSizes)
    if (data.promoCodes) setPromoCodes(data.promoCodes)
    if (data.shippingOptions) setShippingOptions(data.shippingOptions)
    if (data.storefront) setStorefront(data.storefront)
    if (data.communityBlends) setCommunityBlends(data.communityBlends)
    if (data.orders) setOrders(data.orders)
  }, [])

  const resetDomain = useCallback(
    (domain: ResetDomain) => applySnapshot(getDomainSeed(domain)),
    [applySnapshot],
  )

  const resetAllDemoData = useCallback(() => {
    const fresh = resetDemoData()
    setProducts(fresh.products)
    setNotes(fresh.notes)
    setCommunityBlends(fresh.communityBlends)
    setOrders(fresh.orders)
    setPromoCodes(fresh.promoCodes)
    setBottleSizes(fresh.bottleSizes)
    setShippingOptions(fresh.shippingOptions)
    setStorefront(fresh.storefront)
    window.dispatchEvent(new CustomEvent('fng:demo-reset'))
  }, [])

  const value = useMemo<StoreDataContextValue>(
    () => ({
      products,
      notes,
      communityBlends,
      visibleBlends,
      orders,
      promoCodes,
      bottleSizes,
      shippingOptions,
      activeShippingOptions,
      storefront,
      addProduct,
      updateProduct,
      archiveProduct,
      restoreProduct,
      deleteProduct,
      addNote,
      updateNote,
      archiveNote,
      restoreNote,
      deleteNote,
      updateBottleBasePrice,
      addShippingOption,
      updateShippingOption,
      archiveShippingOption,
      restoreShippingOption,
      deleteShippingOption,
      updateStorefront,
      addCommunityBlend,
      toggleLikeBlend,
      incrementBlendPurchases,
      setBlendHidden,
      setBlendFeatured,
      deleteCommunityBlend,
      addOrder,
      updateOrderStatus,
      advanceOrderStatus,
      confirmOrderReceived,
      togglePromoActive,
      addPromoCode,
      updatePromoCode,
      archivePromoCode,
      restorePromoCode,
      deletePromoCode,
      resetDomain,
      applySnapshot,
      resetAllDemoData,
    }),
    [
      products,
      notes,
      communityBlends,
      visibleBlends,
      orders,
      promoCodes,
      bottleSizes,
      shippingOptions,
      activeShippingOptions,
      storefront,
      addProduct,
      updateProduct,
      archiveProduct,
      restoreProduct,
      deleteProduct,
      addNote,
      updateNote,
      archiveNote,
      restoreNote,
      deleteNote,
      updateBottleBasePrice,
      addShippingOption,
      updateShippingOption,
      archiveShippingOption,
      restoreShippingOption,
      deleteShippingOption,
      updateStorefront,
      addCommunityBlend,
      toggleLikeBlend,
      incrementBlendPurchases,
      setBlendHidden,
      setBlendFeatured,
      deleteCommunityBlend,
      addOrder,
      updateOrderStatus,
      advanceOrderStatus,
      confirmOrderReceived,
      togglePromoActive,
      addPromoCode,
      updatePromoCode,
      archivePromoCode,
      restorePromoCode,
      deletePromoCode,
      resetDomain,
      applySnapshot,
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
