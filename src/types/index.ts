export type BottleSizeMl = 30 | 50 | 100
export type ConcentrationCode = 'EDT' | 'EDP' | 'Extrait'
export type NoteLayer = 'top' | 'middle' | 'base'
export type NoteTier = 'essential' | 'artisan' | 'reserve'
export type ScentFamily =
  | 'Citrus'
  | 'Fresh'
  | 'Floral'
  | 'Woody'
  | 'Gourmand'
  | 'Oriental / Spicy'
export type Occasion =
  | 'Daily'
  | 'Office'
  | 'Date Night'
  | 'Sport / Outdoor'
  | 'Formal'
export type UserRole = 'customer' | 'creator' | 'admin'
export type OrderStatus =
  | 'Paid'
  | 'Mixing in Lab'
  | 'Quality Check'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
export type PaymentMethod = 'QRIS' | 'Virtual Account' | 'E-Wallet'

export interface BottleSizeConfig {
  sizeMl: BottleSizeMl
  label: string
  basePrice: number
}

export interface ConcentrationConfig {
  code: ConcentrationCode
  name: string
  oilRatio: number
  longevity: string
  description: string
}

export interface TierConfig {
  name: string
  pricePerMl: number
  badgeColor: string
}

export interface LayerGuardrail {
  min: number
  max: number
  default: number
}

export interface PricingConfig {
  bottleSizes: BottleSizeConfig[]
  concentrations: ConcentrationConfig[]
  tiers: Record<NoteTier, TierConfig>
  pyramidGuardrails: Record<NoteLayer, LayerGuardrail>
  creatorRewardRules: {
    rewardPerBottle: number
    minSubtotalToRedeem: number
    maxRedeemPercentOfSubtotal: number
    allowSelfPurchaseReward: boolean
    remixMinPercentShift: number
  }
  roundingStep: number
}

export interface PerfumeNote {
  id: string
  name: string
  layer: NoteLayer
  family: ScentFamily
  tier: NoteTier
  pricePerMl: number
  colorHex: string
  intensity: 1 | 2 | 3 | 4 | 5
  inStock: boolean
  shortVibe: string
  description: string
  origin?: string
  smellsLike?: string
  scentProfile?: string[]
  longevityHint?: string
  recommendedPct?: string
  occasions: Occasion[]
  bestPairings: string[]
  /** Archived notes stay resolvable for old formulas but leave Scent Lab and Scentpedia. */
  archived?: boolean
}

export interface BlendSlot {
  noteId: string
  pct: number
}

export interface BlendComposition {
  top: BlendSlot
  middle: BlendSlot
  base: BlendSlot
}

export interface CartBlendSlot {
  noteId: string
  name: string
  pct: number
}

export interface CartBlendComposition {
  top: CartBlendSlot
  middle: CartBlendSlot
  base: CartBlendSlot
}

export interface BlendRemixSource {
  blendId: string
  blendName: string
  creatorHandle: string
}

export interface CommunityBlend {
  id: string
  name: string
  creatorId: string
  creatorHandle: string
  description: string
  occasion: Occasion
  dominantFamily: ScentFamily
  composition: BlendComposition
  recommendedSize: BottleSizeMl
  recommendedConcentration: ConcentrationCode
  likes: number
  likedBy: string[]
  purchaseCount: number
  isRemix: boolean
  remixedFrom: BlendRemixSource | null
  createdAt: string
  /** Admin moderation: hidden recipes leave every public surface. */
  hidden?: boolean
  /** Admin moderation: featured recipes are sorted first. */
  featured?: boolean
}

export interface SavedCustomFormula {
  id: string
  name: string
  labelSubtitle?: string
  sizeMl: BottleSizeMl
  concentration: ConcentrationCode
  composition: BlendComposition
  savedAt: string
}

export interface DemoUser {
  id: string
  name: string
  handle: string
  email: string
  role: UserRole
  creatorCredit: number
  savedFormulaIds: string[]
  savedFormulas?: SavedCustomFormula[]
  isDemoAccount: boolean
  password?: string
}

export interface PromoCode {
  code: string
  description: string
  type: 'percent' | 'fixed' | 'shipping'
  value: number
  minSubtotal: number
  maxDiscount: number
  appliesTo: 'all' | 'custom' | 'shipping'
  active: boolean
  /** Alternative threshold: eligible when the scoped cart holds at least this many bottles. */
  minBottles?: number
  /** Optional storefront headline (Penawaran Atelier). */
  title?: string
  /** Optional storefront benefit sentence (Penawaran Atelier). */
  benefit?: string
  /** Shown as a card in Penawaran Atelier on the home page. */
  featured?: boolean
  /** Shown in the announcement banner (only one promo at a time). */
  showInBanner?: boolean
  /** Archived promos are hidden from the storefront and cannot be applied. */
  archived?: boolean
}

export interface ShippingOption {
  id: string
  courier: string
  eta: string
  cost: number
  /** Inactive couriers are hidden from Checkout. Defaults to true. */
  active?: boolean
  archived?: boolean
}

export interface StorefrontSettings {
  announcement: { enabled: boolean; text: string }
  atelier: { enabled: boolean; eyebrow: string; title: string; description: string }
  freeShipping: { enabled: boolean; progressCopy: string; metCopy: string }
}

export interface ShippingAddress {
  recipient: string
  phone: string
  address: string
  city: string
}

export interface UnifiedCartItem {
  cartItemId: string
  type: 'signature' | 'custom' | 'community'
  name: string
  sizeMl: BottleSizeMl
  concentration: ConcentrationCode
  unitPrice: number
  quantity: number
  // Signature fields
  productId?: string
  variantId?: string
  slug?: string
  image?: string
  colors?: [string, string]
  // Custom / Community fields
  labelSubtitle?: string
  composition?: CartBlendComposition
  // Community fields
  blendId?: string
  creatorId?: string
  creatorHandle?: string
}

export type OrderReceivedBy = 'customer' | 'admin'

export interface Order {
  orderId: string
  userId: string
  createdAt: string
  status: OrderStatus
  paymentMethod: PaymentMethod
  shippingOption: {
    id: string
    courier: string
    cost: number
  }
  shippingAddress: ShippingAddress
  items: UnifiedCartItem[]
  subtotal: number
  promoCode: string | null
  promoDiscount: number
  creatorCreditUsed: number
  shippingCost: number
  grandTotal: number
  /** ISO timestamp recorded when the order is confirmed received / marked Delivered. */
  receivedAt?: string
  /** Who marked the order as received/completed. */
  receivedBy?: OrderReceivedBy
}

// Signature Collection (existing ready-to-wear catalog, converted to retail ml)
export interface ProductVariant {
  id: string
  sizeMl: BottleSizeMl
  price: number
  available: boolean
  promo?: { price: number; startsAt: string; endsAt: string }
}

export interface ProductAccord {
  name: string
  score: number
}

export interface ProductNotes {
  top: string
  middle: string
  base: string
}

export interface Product {
  id: string
  name: string
  brand: string
  gender: 'Pria' | 'Wanita' | 'Unisex'
  family: ScentFamily
  occasions: Occasion[]
  concentration: ConcentrationCode
  badges: Array<'viral' | 'new' | 'best' | 'selection' | 'promo'>
  desc: string
  notes: ProductNotes
  accords: ProductAccord[]
  colors: [string, string]
  variants: ProductVariant[]
  slug: string
  published: boolean
  createdAt: string
  image?: string
  /** Archived products are unpublished and tucked away in Admin. */
  archived?: boolean
}

export interface CollectionItem {
  key: 'viral' | 'new' | 'best' | 'selection' | 'promo'
  name: string
  desc: string
  tint: string
  pick: string
}
