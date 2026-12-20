import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { calculateSubtotal } from '../lib/checkout'
import { getVariantPrice } from '../lib/pricing'
import { syncCartItems } from '../lib/cartSync'
import { isPromoLive } from '../lib/promos'
import {
  ensureSeedStorage,
  readStorage,
  STORAGE_KEYS,
  writeStorage,
} from '../lib/storage'
import type { Product, ProductVariant, UnifiedCartItem } from '../types'
import { useStoreData } from './storeData'

interface CartContextValue {
  items: UnifiedCartItem[]
  count: number
  subtotal: number
  storageError: boolean
  /** Set when Admin changes removed items from the cart. */
  syncNotice: string | null
  dismissSyncNotice: () => void
  appliedPromoCode: string
  drawerOpen: boolean
  lastAddedItem: UnifiedCartItem | null
  addSignatureItem: (product: Product, variant: ProductVariant, quantity?: number) => boolean
  addCartItem: (item: Omit<UnifiedCartItem, 'cartItemId'>) => void
  updateQuantity: (cartItemId: string, quantity: number) => void
  removeItem: (cartItemId: string) => void
  clearCart: () => void
  applyPromoCode: (code: string) => void
  clearPromoCode: () => void
  openDrawer: () => void
  closeDrawer: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

function validQuantity(q: number): boolean {
  return Number.isSafeInteger(q) && q >= 1 && q <= 99
}

export function CartProvider({ children }: { children: ReactNode }) {
  ensureSeedStorage()
  const { promoCodes, products, notes, bottleSizes, communityBlends } = useStoreData()

  const [items, setItems] = useState<UnifiedCartItem[]>(() => {
    const raw = readStorage<UnifiedCartItem[]>(STORAGE_KEYS.cart, [])
    return Array.isArray(raw) ? raw.filter((item) => item && item.cartItemId && item.quantity > 0) : []
  })
  const [appliedPromoCode, setAppliedPromoCode] = useState<string>(() => {
    const raw = readStorage<string>(STORAGE_KEYS.pendingPromo, '')
    return typeof raw === 'string' ? raw.trim().toUpperCase() : ''
  })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [lastAddedItem, setLastAddedItem] = useState<UnifiedCartItem | null>(null)
  const [storageError, setStorageError] = useState(false)
  const [syncNotice, setSyncNotice] = useState<string | null>(null)

  useEffect(() => {
    const ok = writeStorage(STORAGE_KEYS.cart, items)
    setStorageError(!ok && typeof window !== 'undefined')
  }, [items])

  useEffect(() => {
    writeStorage(STORAGE_KEYS.pendingPromo, appliedPromoCode)
  }, [appliedPromoCode])

  // Admin edits to products, notes, base pricing or recipes must reach the cart.
  useEffect(() => {
    const result = syncCartItems(items, { products, notes, bottleSizes, blends: communityBlends })
    if (!result.changed) return
    setItems(result.items)
    if (result.removed.length > 0) {
      setSyncNotice(
        `${result.removed.join(', ')} dihapus dari Cart karena sudah tidak tersedia. Harga item lain sudah diperbarui.`,
      )
    }
  }, [items, products, notes, bottleSizes, communityBlends])

  // A promo that Admin disabled, archived or deleted must not linger in the cart.
  useEffect(() => {
    if (!appliedPromoCode) return
    const promo = promoCodes.find((p) => p.code.toUpperCase() === appliedPromoCode)
    if (!promo || !isPromoLive(promo)) setAppliedPromoCode('')
  }, [promoCodes, appliedPromoCode])

  useEffect(() => {
    const onReset = () => {
      setItems([])
      setAppliedPromoCode('')
      setDrawerOpen(false)
      setLastAddedItem(null)
    }
    window.addEventListener('fng:demo-reset', onReset)
    return () => window.removeEventListener('fng:demo-reset', onReset)
  }, [])

  const addSignatureItem = useCallback(
    (product: Product, variant: ProductVariant, quantity = 1) => {
      if (!product.published || !variant.available || !validQuantity(quantity)) return false
      const unitPrice = getVariantPrice(variant)
      const nextItem: UnifiedCartItem = {
        cartItemId: `sig-${product.id}-${variant.id}`,
        type: 'signature',
        name: product.name,
        sizeMl: variant.sizeMl,
        concentration: product.concentration,
        unitPrice,
        quantity,
        productId: product.id,
        variantId: variant.id,
        slug: product.slug,
        image: product.image,
        colors: product.colors,
      }
      setItems((prev) => {
        const existing = prev.find(
          (i) =>
            i.type === 'signature' &&
            i.productId === product.id &&
            i.variantId === variant.id,
        )
        if (existing) {
          return prev.map((i) =>
            i.cartItemId === existing.cartItemId
              ? { ...i, unitPrice, quantity: Math.min(99, i.quantity + quantity) }
              : i,
          )
        }
        return [...prev, nextItem]
      })
      setLastAddedItem(nextItem)
      setDrawerOpen(true)
      return true
    },
    [],
  )

  const addCartItem = useCallback((item: Omit<UnifiedCartItem, 'cartItemId'>) => {
    const fallbackId = `${item.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const added: UnifiedCartItem = { ...item, cartItemId: fallbackId }
    setItems((prev) => {
      // Merge identical community items (same blendId, sizeMl, concentration)
      if (item.type === 'community' && item.blendId) {
        const existing = prev.find(
          (i) =>
            i.type === 'community' &&
            i.blendId === item.blendId &&
            i.sizeMl === item.sizeMl &&
            i.concentration === item.concentration,
        )
        if (existing) {
          return prev.map((i) =>
            i.cartItemId === existing.cartItemId
              ? { ...i, unitPrice: item.unitPrice, quantity: Math.min(99, i.quantity + item.quantity) }
              : i,
          )
        }
      }
      return [...prev, added]
    })
    setLastAddedItem(added)
    setDrawerOpen(true)
  }, [])

  const updateQuantity = useCallback((cartItemId: string, quantity: number) => {
    if (!validQuantity(quantity)) return
    setItems((prev) =>
      prev.map((item) => (item.cartItemId === cartItemId ? { ...item, quantity } : item)),
    )
  }, [])

  const removeItem = useCallback((cartItemId: string) => {
    setItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId))
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
    setAppliedPromoCode('')
  }, [])

  const dismissSyncNotice = useCallback(() => setSyncNotice(null), [])

  const applyPromoCode = useCallback((code: string) => {
    setAppliedPromoCode(code.trim().toUpperCase())
  }, [])

  const clearPromoCode = useCallback(() => {
    setAppliedPromoCode('')
  }, [])

  const openDrawer = useCallback(() => setDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const count = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items])
  const subtotal = useMemo(() => calculateSubtotal(items), [items])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count,
      subtotal,
      storageError,
      syncNotice,
      dismissSyncNotice,
      appliedPromoCode,
      drawerOpen,
      lastAddedItem,
      addSignatureItem,
      addCartItem,
      updateQuantity,
      removeItem,
      clearCart,
      applyPromoCode,
      clearPromoCode,
      openDrawer,
      closeDrawer,
    }),
    [
      items,
      count,
      subtotal,
      storageError,
      syncNotice,
      dismissSyncNotice,
      appliedPromoCode,
      drawerOpen,
      lastAddedItem,
      addSignatureItem,
      addCartItem,
      updateQuantity,
      removeItem,
      clearCart,
      applyPromoCode,
      clearPromoCode,
      openDrawer,
      closeDrawer,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
