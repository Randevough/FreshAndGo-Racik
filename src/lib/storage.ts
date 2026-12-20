import { PRODUCTS } from '../data/products'
import {
  PRICING_CONFIG,
  SEED_COMMUNITY_BLENDS,
  SEED_NOTES,
  SEED_ORDERS,
  SEED_PROMO_CODES,
  SEED_USERS,
  SHIPPING_OPTIONS,
} from '../data/seed'
import { DEFAULT_STOREFRONT } from './storefront'
import type {
  BottleSizeConfig,
  CommunityBlend,
  DemoUser,
  Order,
  PerfumeNote,
  Product,
  PromoCode,
  ShippingOption,
  StorefrontSettings,
  UnifiedCartItem,
} from '../types'

export const STORAGE_PREFIX = 'fng_perfume_v1_'

export const STORAGE_KEYS = {
  notes: `${STORAGE_PREFIX}notes`,
  communityBlends: `${STORAGE_PREFIX}communityBlends`,
  users: `${STORAGE_PREFIX}users`,
  currentUser: `${STORAGE_PREFIX}currentUser`,
  cart: `${STORAGE_PREFIX}cart`,
  orders: `${STORAGE_PREFIX}orders`,
  promoCodes: `${STORAGE_PREFIX}promoCodes`,
  pendingPromo: `${STORAGE_PREFIX}pendingPromo`,
  products: `${STORAGE_PREFIX}products`,
  bottleSizes: `${STORAGE_PREFIX}bottleSizes`,
  shippingOptions: `${STORAGE_PREFIX}shippingOptions`,
  storefront: `${STORAGE_PREFIX}storefront`,
} as const

export type StorageKeyName = keyof typeof STORAGE_KEYS

function getStorage(): Storage | null {
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
      ? globalThis.localStorage
      : null
  } catch {
    return null
  }
}

export function readStorage<T>(key: string, fallback: T): T {
  const storage = getStorage()
  if (!storage) return structuredClone(fallback)
  try {
    const raw = storage.getItem(key)
    if (raw === null) return structuredClone(fallback)
    return JSON.parse(raw) as T
  } catch {
    return structuredClone(fallback)
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  const storage = getStorage()
  if (!storage) return false
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function getSeedSnapshot(): {
  notes: PerfumeNote[]
  communityBlends: CommunityBlend[]
  users: DemoUser[]
  currentUser: string | null
  cart: UnifiedCartItem[]
  orders: Order[]
  promoCodes: PromoCode[]
  products: Product[]
  bottleSizes: BottleSizeConfig[]
  shippingOptions: ShippingOption[]
  storefront: StorefrontSettings
} {
  return {
    notes: structuredClone(SEED_NOTES),
    communityBlends: structuredClone(SEED_COMMUNITY_BLENDS),
    users: structuredClone(SEED_USERS),
    currentUser: null,
    cart: [],
    orders: structuredClone(SEED_ORDERS),
    promoCodes: structuredClone(SEED_PROMO_CODES),
    products: structuredClone(PRODUCTS),
    bottleSizes: structuredClone(PRICING_CONFIG.bottleSizes),
    shippingOptions: structuredClone(SHIPPING_OPTIONS),
    storefront: structuredClone(DEFAULT_STOREFRONT),
  }
}

/**
 * Hydrates any missing `fng_perfume_v1_*` keys with fresh seed data.
 */
export function ensureSeedStorage(): void {
  const storage = getStorage()
  if (!storage) return
  const seed = getSeedSnapshot()
  const entries: Array<[string, unknown]> = [
    [STORAGE_KEYS.notes, seed.notes],
    [STORAGE_KEYS.communityBlends, seed.communityBlends],
    [STORAGE_KEYS.users, seed.users],
    [STORAGE_KEYS.cart, seed.cart],
    [STORAGE_KEYS.orders, seed.orders],
    [STORAGE_KEYS.promoCodes, seed.promoCodes],
    [STORAGE_KEYS.products, seed.products],
    [STORAGE_KEYS.bottleSizes, seed.bottleSizes],
    [STORAGE_KEYS.shippingOptions, seed.shippingOptions],
    [STORAGE_KEYS.storefront, seed.storefront],
  ]
  for (const [key, value] of entries) {
    if (storage.getItem(key) === null) {
      writeStorage(key, value)
    }
  }
}

/**
 * Clears all `fng_perfume_v1_*` keys and writes fresh seed data back.
 */
export function resetDemoData(): ReturnType<typeof getSeedSnapshot> {
  const storage = getStorage()
  const seed = getSeedSnapshot()
  if (storage) {
    for (const key of Object.values(STORAGE_KEYS)) {
      try {
        storage.removeItem(key)
      } catch {
        // ignore storage removal errors in restricted environments
      }
    }
    writeStorage(STORAGE_KEYS.notes, seed.notes)
    writeStorage(STORAGE_KEYS.communityBlends, seed.communityBlends)
    writeStorage(STORAGE_KEYS.users, seed.users)
    writeStorage(STORAGE_KEYS.currentUser, seed.currentUser)
    writeStorage(STORAGE_KEYS.cart, seed.cart)
    writeStorage(STORAGE_KEYS.orders, seed.orders)
    writeStorage(STORAGE_KEYS.promoCodes, seed.promoCodes)
    writeStorage(STORAGE_KEYS.products, seed.products)
    writeStorage(STORAGE_KEYS.bottleSizes, seed.bottleSizes)
    writeStorage(STORAGE_KEYS.shippingOptions, seed.shippingOptions)
    writeStorage(STORAGE_KEYS.storefront, seed.storefront)
  }
  return seed
}
