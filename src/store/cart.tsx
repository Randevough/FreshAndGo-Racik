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
import {
  ensureSeedStorage,
  readStorage,
  STORAGE_KEYS,
  writeStorage,
} from '../lib/storage'
import type { Product, ProductVariant, UnifiedCartItem } from '../types'

interface CartContextValue {
  items: UnifiedCartItem[]
  count: number
  subtotal: number
  storageError: boolean
  addSignatureItem: (product: Product, variant: ProductVariant, quantity?: number) => boolean
  addCartItem: (item: Omit<UnifiedCartItem, 'cartItemId'>) => void
  updateQuantity: (cartItemId: string, quantity: number) => void
  removeItem: (cartItemId: string) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

function validQuantity(q: number): boolean {
  return Number.isSafeInteger(q) && q >= 1 && q <= 99
}

export function CartProvider({ children }: { children: ReactNode }) {
  ensureSeedStorage()

  const [items, setItems] = useState<UnifiedCartItem[]>(() => {
    const raw = readStorage<UnifiedCartItem[]>(STORAGE_KEYS.cart, [])
    return Array.isArray(raw) ? raw.filter((item) => item && item.cartItemId && item.quantity > 0) : []
  })
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    const ok = writeStorage(STORAGE_KEYS.cart, items)
    setStorageError(!ok && typeof window !== 'undefined')
  }, [items])

  useEffect(() => {
    const onReset = () => setItems([])
    window.addEventListener('fng:demo-reset', onReset)
    return () => window.removeEventListener('fng:demo-reset', onReset)
  }, [])

  const addSignatureItem = useCallback(
    (product: Product, variant: ProductVariant, quantity = 1) => {
      if (!product.published || !variant.available || !validQuantity(quantity)) return false
      const unitPrice = getVariantPrice(variant)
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
        return [
          ...prev,
          {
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
          },
        ]
      })
      return true
    },
    [],
  )

  const addCartItem = useCallback((item: Omit<UnifiedCartItem, 'cartItemId'>) => {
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
      const id = `${item.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      return [...prev, { ...item, cartItemId: id }]
    })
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
  }, [])

  const count = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items])
  const subtotal = useMemo(() => calculateSubtotal(items), [items])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count,
      subtotal,
      storageError,
      addSignatureItem,
      addCartItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      count,
      subtotal,
      storageError,
      addSignatureItem,
      addCartItem,
      updateQuantity,
      removeItem,
      clearCart,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
