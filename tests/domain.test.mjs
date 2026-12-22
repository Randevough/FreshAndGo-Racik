import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { buildSync } from 'esbuild'

const entry = `
export * from './src/data/seed'
export * from './src/data/products'
export * from './src/lib/scentPricing'
export * from './src/lib/checkout'
export * from './src/lib/storage'
export * from './src/lib/pricing'
export * from './src/lib/promos'
export * from './src/lib/hydrate'
export * from './src/lib/orderStatus'
export * from './src/lib/cartSync'
export * from './src/lib/adminInput'
export * from './src/lib/slug'
export * from './src/lib/storefront'
export * from './src/lib/adminQueue'
export * from './src/lib/snapshot'
export * from './src/lib/domainReset'
`

const result = buildSync({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
})

const mod = { exports: {} }
new Function('require', 'module', 'exports', result.outputFiles[0].text)(
  createRequire(import.meta.url),
  mod,
  mod.exports,
)

const {
  SEED_NOTES,
  SEED_COMMUNITY_BLENDS,
  SEED_USERS,
  SEED_PROMO_CODES,
  PRODUCTS,
  calculateCustomPrice,
  normalizePyramid,
  getValidPairings,
  validatePromoCode,
  calculateMaxCreatorCredit,
  calculateCheckoutTotals,
  calculateCreatorRewards,
  validateRemixComposition,
  hydrateNotes,
  hydratePromoCodes,
  hydrateOrders,
  getFeaturedPromos,
  getBannerPromo,
  getFreeShippingPromo,
  getPromoEligibility,
  buildPromoCartContext,
  getPromoPreview,
  validatePromoInput,
  ORDER_STATUS_OPTIONS,
  ORDER_STATUS_FLOW,
  canCustomerConfirmReceived,
  getNextOrderStatus,
  getOrderStatusLabel,
  isOrderClosed,
  hydrateProducts,
  hydrateBottleSizes,
  hydrateShippingOptions,
  hydrateStorefront,
  hydrateCommunityBlends,
  syncCartItems,
  validateProductInput,
  validateNoteInput,
  validateShippingInput,
  slugify,
  uniqueId,
  fillCopy,
  DEFAULT_STOREFRONT,
  SHIPPING_OPTIONS,
  PRICING_CONFIG,
  buildActionQueue,
  pickFilter,
  buildSnapshot,
  validateSnapshot,
  validateSnapshotText,
  snapshotFileName,
  RESET_DOMAINS,
  getDomainSeed,
  getSeedForImpact,
  getSeedSnapshot,
  SNAPSHOT_APP,
} = mod.exports

test('PRD Dynamic Pricing: all 4 verification test cases match exact IDR outputs', () => {
  // Case 1: 30ml EDT + 3 Essential notes (Rp 7.000/ml each, 30/40/30%) => Rp 106.500
  const essentialNotes = SEED_NOTES.map((n) =>
    n.id === 'note-white-musk' ? { ...n, pricePerMl: 7000 } : n,
  )
  const case1 = calculateCustomPrice({
    bottleSizeMl: 30,
    concentration: 'EDT',
    composition: {
      top: { noteId: 'note-bergamot', pct: 30 },
      middle: { noteId: 'note-green-tea', pct: 40 },
      base: { noteId: 'note-white-musk', pct: 30 },
    },
    notes: essentialNotes,
  })
  assert.equal(case1.finalPrice, 106500)

  // Case 2: 50ml EDP + Bergamot (30%, 7k) + Vanilla (40%, 10k) + Oud (30%, 15k) => Rp 247.500
  const case2 = calculateCustomPrice({
    bottleSizeMl: 50,
    concentration: 'EDP',
    composition: {
      top: { noteId: 'note-bergamot', pct: 30 },
      middle: { noteId: 'note-vanilla', pct: 40 },
      base: { noteId: 'note-oud', pct: 30 },
    },
    notes: SEED_NOTES,
  })
  assert.equal(case2.finalPrice, 247500)

  // Case 3: 50ml Extrait + 3 Reserve notes (15k/ml each, 25/40/35%) => Rp 377.500
  const reserveNotes = SEED_NOTES.map((n) =>
    n.id === 'note-rose' ? { ...n, pricePerMl: 15000 } : n,
  )
  const case3 = calculateCustomPrice({
    bottleSizeMl: 50,
    concentration: 'Extrait',
    composition: {
      top: { noteId: 'note-saffron', pct: 25 },
      middle: { noteId: 'note-rose', pct: 40 },
      base: { noteId: 'note-oud', pct: 35 },
    },
    notes: reserveNotes,
  })
  assert.equal(case3.finalPrice, 377500)

  // Case 4: 50ml EDP + Bergamot (30%, 7k) + Green Tea (40%, 7k) + Cedarwood (30%, 10k) => Rp 214.000
  const case4 = calculateCustomPrice({
    bottleSizeMl: 50,
    concentration: 'EDP',
    composition: {
      top: { noteId: 'note-bergamot', pct: 30 },
      middle: { noteId: 'note-green-tea', pct: 40 },
      base: { noteId: 'note-cedarwood', pct: 30 },
    },
    notes: SEED_NOTES,
  })
  assert.equal(case4.finalPrice, 214000)
})

test('normalizePyramid always sums strictly to 100 and enforces guardrails', () => {
  let state = { top: 30, middle: 40, base: 30 }
  const moves = [
    ['top', 5],
    ['top', 99],
    ['middle', 10],
    ['middle', 80],
    ['base', 50],
    ['base', 20],
    ['top', 27],
    ['middle', 33],
    ['base', 41],
  ]
  for (const [layer, val] of moves) {
    state = normalizePyramid(state, layer, val)
    assert.equal(state.top + state.middle + state.base, 100)
    assert.ok(state.top >= 15 && state.top <= 40, `top out of range: ${state.top}`)
    assert.ok(state.middle >= 20 && state.middle <= 50, `middle out of range: ${state.middle}`)
    assert.ok(state.base >= 20 && state.base <= 50, `base out of range: ${state.base}`)
  }
})

test('seed data integrity: valid pairings, all creators registered, 3 demo accounts, 12 retail products', () => {
  const noteIds = new Set(SEED_NOTES.map((n) => n.id))
  assert.equal(SEED_NOTES.length, 30)
  assert.equal(SEED_NOTES.filter((n) => n.layer === 'top').length, 10)
  assert.equal(SEED_NOTES.filter((n) => n.layer === 'middle').length, 10)
  assert.equal(SEED_NOTES.filter((n) => n.layer === 'base').length, 10)
  for (const note of SEED_NOTES) {
    assert.ok(note.origin && note.smellsLike && note.scentProfile?.length >= 3, `Missing detail metadata on ${note.id}`)
    assert.ok(note.longevityHint && note.recommendedPct, `Missing guidance metadata on ${note.id}`)
    for (const pairId of note.bestPairings) {
      assert.ok(noteIds.has(pairId), `Broken pairing ${pairId} on ${note.id}`)
    }
    // Defensive pairing lookup ignores missing ids
    const fakeNote = { ...note, bestPairings: [...note.bestPairings, 'note-does-not-exist'] }
    assert.equal(getValidPairings(SEED_NOTES, fakeNote).length, note.bestPairings.length)
  }

  const userIds = new Set(SEED_USERS.map((u) => u.id))
  for (const blend of SEED_COMMUNITY_BLENDS) {
    assert.ok(userIds.has(blend.creatorId), `Missing creator ${blend.creatorId} for ${blend.id}`)
  }
  assert.equal(SEED_USERS.filter((u) => u.isDemoAccount).length, 3)

  assert.equal(PRODUCTS.length, 12)
  for (const p of PRODUCTS) {
    assert.ok(p.family && p.concentration && p.occasions.length > 0)
    assert.deepEqual(
      p.variants.map((v) => v.sizeMl),
      [30, 50, 100],
    )
    assert.deepEqual(
      p.variants.map((v) => v.price),
      [119000, 169000, 259000],
    )
  }
})

test('promo validation handles FRESH15, WELCOME20K, ONGKIRFREE, and LABDAY25 custom-only', () => {
  const sigItem = {
    cartItemId: 's1',
    type: 'signature',
    name: 'Sahara Oud',
    sizeMl: 50,
    concentration: 'Extrait',
    unitPrice: 169000,
    quantity: 1,
  }
  const customItem = {
    cartItemId: 'c1',
    type: 'custom',
    name: 'Morning Citrus Walk',
    sizeMl: 50,
    concentration: 'EDP',
    unitPrice: 214000,
    quantity: 1,
  }

  // LABDAY25 rejected when only signature items exist
  const labRejected = validatePromoCode('LABDAY25', SEED_PROMO_CODES, [sigItem], 25000)
  assert.equal(labRejected.valid, false)

  // LABDAY25 applies 25% strictly on customSubtotal (214000 * 0.25 = 53500)
  const labApplied = validatePromoCode('LABDAY25', SEED_PROMO_CODES, [sigItem, customItem], 25000)
  assert.equal(labApplied.valid, true)
  assert.equal(labApplied.productDiscount, 53500)

  // FRESH15 capped at 50.000
  const fresh = validatePromoCode('FRESH15', SEED_PROMO_CODES, [sigItem, customItem], 25000)
  assert.equal(fresh.valid, true)
  assert.equal(fresh.productDiscount, 50000)

  // BUNDLE2 requires min 250k and applies fixed 35k discount
  const bundleRejected = validatePromoCode('BUNDLE2', SEED_PROMO_CODES, [sigItem], 15000)
  assert.equal(bundleRejected.valid, false)
  const bundleApplied = validatePromoCode('BUNDLE2', SEED_PROMO_CODES, [sigItem, customItem], 15000)
  assert.equal(bundleApplied.valid, true)
  assert.equal(bundleApplied.productDiscount, 35000)

  // ONGKIRFREE requires min 300k and caps at shipping cost (15k when JNE 15k, 25k when GoSend 35k)
  const ongkirRejected = validatePromoCode('ONGKIRFREE', SEED_PROMO_CODES, [sigItem], 15000)
  assert.equal(ongkirRejected.valid, false)
  const ongkirJne = validatePromoCode('ONGKIRFREE', SEED_PROMO_CODES, [sigItem, customItem], 15000)
  assert.equal(ongkirJne.shippingDiscount, 15000)
  const ongkirGoSend = validatePromoCode('ONGKIRFREE', SEED_PROMO_CODES, [sigItem, customItem], 35000)
  assert.equal(ongkirGoSend.shippingDiscount, 25000)
})

test('Creator Credit anti-abuse: min 150k, max 30% cap, no self-purchase reward', () => {
  assert.deepEqual(calculateMaxCreatorCredit(40000, 149000), { eligible: false, maxUsable: 0 })
  assert.deepEqual(calculateMaxCreatorCredit(100000, 200000), { eligible: true, maxUsable: 60000 })
  assert.deepEqual(calculateMaxCreatorCredit(40000, 200000), { eligible: true, maxUsable: 40000 })

  const commItems = [
    {
      cartItemId: 'cm1',
      type: 'community',
      name: 'Jakarta After Rain',
      sizeMl: 50,
      concentration: 'EDP',
      unitPrice: 214000,
      quantity: 2,
      blendId: 'blend-jakarta-rain',
      creatorId: 'user-creator',
      creatorHandle: '@nadia.scents',
    },
    {
      cartItemId: 'cm2',
      type: 'community',
      name: 'Quiet Luxury 9-to-5',
      sizeMl: 50,
      concentration: 'EDP',
      unitPrice: 227500,
      quantity: 1,
      blendId: 'blend-quiet-office',
      creatorId: 'user-dimas',
      creatorHandle: '@dimas_aroma',
    },
  ]

  // When Nadia buys her own blend + Dimas's blend: Nadia gets 0, Dimas gets +10.000
  const nadiaRewards = calculateCreatorRewards(commItems, 'user-creator')
  assert.equal(nadiaRewards['user-creator'], undefined)
  assert.equal(nadiaRewards['user-dimas'], 10000)

  // When Rafi buys both: Nadia gets +20.000 (2 bottles), Dimas gets +10.000
  const rafiRewards = calculateCreatorRewards(commItems, 'user-customer')
  assert.equal(rafiRewards['user-creator'], 20000)
  assert.equal(rafiRewards['user-dimas'], 10000)

  // Grand total clamps >= 0 and stacks promo + credit cleanly
  const totals = calculateCheckoutTotals({
    items: [commItems[0]],
    shippingCost: 25000,
    promoCode: 'FRESH15',
    promoCodes: SEED_PROMO_CODES,
    useCreatorCredit: true,
    userCredit: 40000,
  })
  assert.equal(totals.subtotal, 428000)
  assert.equal(totals.promoDiscount, 50000)
  assert.equal(totals.creatorCreditUsed, 40000)
  assert.equal(totals.grandTotal, 428000 - 50000 - 40000 + 25000)
})

test('validateRemixComposition blocks copycats and allows >=1 note change or >=15% shift', () => {
  const orig = {
    top: { noteId: 'note-bergamot', pct: 20 },
    middle: { noteId: 'note-espresso', pct: 45 },
    base: { noteId: 'note-vanilla', pct: 35 },
  }

  // Exact copy -> blocked
  assert.equal(validateRemixComposition(orig, orig).valid, false)

  // Small 10% shift with same notes -> blocked
  assert.equal(
    validateRemixComposition(orig, {
      top: { noteId: 'note-bergamot', pct: 30 },
      middle: { noteId: 'note-espresso', pct: 35 },
      base: { noteId: 'note-vanilla', pct: 35 },
    }).valid,
    false,
  )

  // 15% shift with same notes -> allowed
  assert.equal(
    validateRemixComposition(orig, {
      top: { noteId: 'note-bergamot', pct: 35 },
      middle: { noteId: 'note-espresso', pct: 30 },
      base: { noteId: 'note-vanilla', pct: 35 },
    }).valid,
    true,
  )

  // 1 note changed with identical percentages -> allowed
  assert.equal(
    validateRemixComposition(orig, {
      top: { noteId: 'note-bergamot', pct: 20 },
      middle: { noteId: 'note-espresso', pct: 45 },
      base: { noteId: 'note-tonka', pct: 35 },
    }).valid,
    true,
  )
})

// ---------------------------------------------------------------------------
// Admin overhaul: storage contract, promo single source of truth, Cancelled status
// ---------------------------------------------------------------------------

const cartItem = (overrides = {}) => ({
  cartItemId: 'i1',
  type: 'signature',
  name: 'Sahara Oud',
  sizeMl: 50,
  concentration: 'EDP',
  unitPrice: 100000,
  quantity: 1,
  ...overrides,
})

test('hydratePromoCodes keeps full edits, archives and permanent deletes across reload', () => {
  const edited = SEED_PROMO_CODES.filter((p) => p.code !== 'WELCOME20K').map((p) =>
    p.code === 'FRESH15'
      ? { ...p, value: 20, maxDiscount: 90000, minSubtotal: 200000, featured: false, showInBanner: false }
      : p.code === 'LABDAY25'
        ? { ...p, archived: true, active: true }
        : p,
  )
  const custom = {
    code: 'ATELIER20',
    description: 'Custom promo',
    type: 'percent',
    value: 20,
    minSubtotal: 100000,
    maxDiscount: 40000,
    appliesTo: 'custom',
    active: true,
    featured: true,
    showInBanner: true,
  }
  const hydrated = hydratePromoCodes(JSON.parse(JSON.stringify([custom, ...edited])))

  const fresh = hydrated.find((p) => p.code === 'FRESH15')
  assert.equal(fresh.value, 20)
  assert.equal(fresh.maxDiscount, 90000)
  assert.equal(fresh.minSubtotal, 200000)
  assert.equal(fresh.featured, false)
  assert.equal(fresh.showInBanner, false)

  // Deleted seed promo must not resurrect
  assert.equal(hydrated.some((p) => p.code === 'WELCOME20K'), false)
  // Archived implies inactive
  const lab = hydrated.find((p) => p.code === 'LABDAY25')
  assert.equal(lab.archived, true)
  assert.equal(lab.active, false)
  // Custom promo keeps appliesTo custom and owns the banner
  const atelier = hydrated.find((p) => p.code === 'ATELIER20')
  assert.equal(atelier.appliesTo, 'custom')
  assert.equal(atelier.showInBanner, true)

  // Second round trip is stable (no seed default creeping back in)
  const again = hydratePromoCodes(JSON.parse(JSON.stringify(hydrated)))
  assert.deepEqual(again, hydrated)
})

test('hydratePromoCodes fills new fields for old stored seeds and rejects garbage', () => {
  const legacy = SEED_PROMO_CODES.map(({ code, description, type, value, minSubtotal, maxDiscount, appliesTo, active }) => ({
    code, description, type, value, minSubtotal, maxDiscount, appliesTo, active,
  }))
  const hydrated = hydratePromoCodes(legacy)
  assert.equal(hydrated.find((p) => p.code === 'BUNDLE2').minBottles, 2)
  assert.equal(hydrated.find((p) => p.code === 'FRESH15').showInBanner, true)
  assert.equal(hydratePromoCodes('nope').length, SEED_PROMO_CODES.length)
  assert.equal(hydratePromoCodes([{ code: '', type: 'fixed' }, 42, null]).length, 0)
  // Only one banner promo survives
  const twoBanners = hydratePromoCodes([
    { ...SEED_PROMO_CODES[0], showInBanner: true },
    { ...SEED_PROMO_CODES[1], showInBanner: true },
  ])
  assert.equal(twoBanners.filter((p) => p.showInBanner).length, 1)
})

test('hydrateNotes keeps full edits and deletions, falls back to seed on garbage', () => {
  const stored = SEED_NOTES.filter((n) => n.id !== 'note-bergamot').map((n) =>
    n.id === 'note-vanilla' ? { ...n, name: 'Vanila Edit', pricePerMl: 9100, inStock: false } : n,
  )
  const hydrated = hydrateNotes(JSON.parse(JSON.stringify(stored)))
  assert.equal(hydrated.some((n) => n.id === 'note-bergamot'), false)
  const vanilla = hydrated.find((n) => n.id === 'note-vanilla')
  assert.equal(vanilla.name, 'Vanila Edit')
  assert.equal(vanilla.pricePerMl, 9100)
  assert.equal(vanilla.inStock, false)
  assert.equal(hydrateNotes(null).length, SEED_NOTES.length)
  assert.equal(hydrateNotes([{ id: 'x' }]).length, SEED_NOTES.length)
})

test('hydrateOrders keeps historical snapshots untouched, including Cancelled', () => {
  const orders = [
    { orderId: 'FNG-1', status: 'Cancelled', items: [{ cartItemId: 'a', unitPrice: 1, quantity: 1 }], grandTotal: 10 },
    { orderId: 'FNG-2', status: 'Delivered', items: [] },
    { broken: true },
  ]
  const hydrated = hydrateOrders(orders, [])
  assert.equal(hydrated.length, 2)
  assert.deepEqual(hydrated[0], orders[0])
})

test('unified promo eligibility: inactive, archived, scope and bottle alternative', () => {
  const bundle = SEED_PROMO_CODES.find((p) => p.code === 'BUNDLE2')
  const one = buildPromoCartContext([cartItem({ unitPrice: 100000, quantity: 1 })])
  const two = buildPromoCartContext([cartItem({ unitPrice: 100000, quantity: 2 })])
  assert.equal(getPromoEligibility(bundle, one).eligible, false)
  assert.equal(getPromoEligibility(bundle, one).shortfall, 150000)
  // 2 bottles qualifies even below Rp 250.000 (matches Beranda copy)
  assert.equal(getPromoEligibility(bundle, two).eligible, true)
  assert.equal(validatePromoCode('BUNDLE2', SEED_PROMO_CODES, [cartItem({ quantity: 2 })]).valid, true)

  const off = { ...bundle, active: false }
  assert.equal(getPromoEligibility(off, two).status, 'inactive')
  const archived = { ...bundle, archived: true }
  assert.equal(getPromoEligibility(archived, two).status, 'inactive')
  assert.equal(validatePromoCode('BUNDLE2', [archived], [cartItem({ quantity: 2 })]).valid, false)

  const lab = SEED_PROMO_CODES.find((p) => p.code === 'LABDAY25')
  assert.equal(getPromoEligibility(lab, one).status, 'wrong-scope')
})

test('storefront selectors only expose live promos from StoreData', () => {
  assert.deepEqual(getFeaturedPromos(SEED_PROMO_CODES).map((p) => p.code), ['FRESH15', 'BUNDLE2', 'ONGKIRFREE'])
  assert.equal(getBannerPromo(SEED_PROMO_CODES).code, 'FRESH15')
  assert.equal(getFreeShippingPromo(SEED_PROMO_CODES).code, 'ONGKIRFREE')
  assert.equal(getFreeShippingPromo(SEED_PROMO_CODES).minSubtotal, 300000)

  const disabled = SEED_PROMO_CODES.map((p) =>
    p.code === 'FRESH15' || p.code === 'ONGKIRFREE' ? { ...p, active: false } : p,
  )
  assert.deepEqual(getFeaturedPromos(disabled).map((p) => p.code), ['BUNDLE2'])
  assert.equal(getBannerPromo(disabled), null)
  assert.equal(getFreeShippingPromo(disabled), null)
})

test('promo input validation and live preview sentence', () => {
  const ok = { code: 'NEWCODE', type: 'percent', value: 10, minSubtotal: 0, maxDiscount: 50000 }
  assert.deepEqual(validatePromoInput(ok, ['FRESH15'], 'create'), {})
  assert.ok(validatePromoInput({ ...ok, code: 'fresh15' }, ['FRESH15'], 'create').code)
  assert.ok(validatePromoInput({ ...ok, code: 'a' }, [], 'create').code)
  assert.ok(validatePromoInput({ ...ok, value: 150 }, [], 'create').value)
  assert.ok(validatePromoInput({ ...ok, maxDiscount: 0 }, [], 'create').maxDiscount)
  assert.ok(validatePromoInput({ ...ok, minBottles: 0 }, [], 'create').minBottles)
  assert.deepEqual(validatePromoInput({ ...ok, code: '' }, [], 'edit'), {})

  const fresh = SEED_PROMO_CODES.find((p) => p.code === 'FRESH15')
  const sentence = getPromoPreview(fresh)
  assert.match(sentence, /15%/)
  assert.match(sentence, /50\.000/)
  assert.match(sentence, /150\.000/)
  assert.doesNotMatch(sentence, /[\u2014\u00B7]/)
})

test('Cancelled order status stays outside the lab flow and is closed', () => {
  assert.ok(ORDER_STATUS_OPTIONS.includes('Cancelled'))
  assert.equal(ORDER_STATUS_FLOW.includes('Cancelled'), false)
  assert.equal(getNextOrderStatus('Cancelled'), null)
  assert.equal(getNextOrderStatus('Delivered'), null)
  assert.equal(getNextOrderStatus('Paid'), 'Mixing in Lab')
  assert.equal(isOrderClosed('Cancelled'), true)
  assert.equal(isOrderClosed('Shipped'), false)
  assert.equal(getOrderStatusLabel('Cancelled'), 'Dibatalkan')
})

// ---------------------------------------------------------------------------
// Admin P1: products, notes, base bottle pricing, shipping, storefront, moderation
// ---------------------------------------------------------------------------

const roundTrip = (v) => JSON.parse(JSON.stringify(v))

test('hydrateProducts keeps edits, archives and permanent deletes across reload', () => {
  const stored = PRODUCTS.filter((p) => p.id !== 'laut-pagi').map((p) => {
    if (p.id === 'sahara-oud') {
      return {
        ...p,
        name: 'Sahara Oud Edit',
        badges: ['new'],
        image: 'images/catalog/perfume-studio.jpg',
        variants: [{ id: '50ml', sizeMl: 50, price: 199000, available: false }],
      }
    }
    if (p.id === 'melati-senja') return { ...p, archived: true, published: true }
    return p
  })
  const custom = {
    id: 'tes-baru',
    slug: 'tes-baru',
    name: 'Tes Baru',
    brand: 'Fresh & Go Signature',
    gender: 'Unisex',
    family: 'Fresh',
    concentration: 'EDP',
    occasions: ['Daily'],
    badges: [],
    desc: 'x',
    notes: { top: 'a', middle: 'b', base: 'c' },
    accords: [],
    colors: ['#B8B5AA', '#EFECE6'],
    variants: [{ id: '30ml', sizeMl: 30, price: 99000, available: true }],
    published: true,
    createdAt: '2026-12-20T00:00:00Z',
  }
  const hydrated = hydrateProducts(roundTrip([custom, ...stored]))

  assert.equal(hydrated.some((p) => p.id === 'laut-pagi'), false, 'deleted seed product stays deleted')
  const sahara = hydrated.find((p) => p.id === 'sahara-oud')
  assert.equal(sahara.name, 'Sahara Oud Edit')
  assert.deepEqual(sahara.badges, ['new'])
  assert.equal(sahara.image, 'images/catalog/perfume-studio.jpg')
  assert.equal(sahara.variants.length, 1)
  assert.equal(sahara.variants[0].price, 199000)
  assert.equal(sahara.variants[0].available, false)
  const melati = hydrated.find((p) => p.id === 'melati-senja')
  assert.equal(melati.archived, true)
  assert.equal(melati.published, false, 'archived implies unpublished')
  assert.equal(hydrated.find((p) => p.id === 'tes-baru').name, 'Tes Baru')
  assert.deepEqual(hydrateProducts(roundTrip(hydrated)), hydrated, 'second round trip is stable')
  assert.equal(hydrateProducts('garbage').length, PRODUCTS.length)
  assert.equal(hydrateProducts([{ id: 'x' }]).length, 0)
})

test('hydrateNotes persists archive flag, intensity and scentpedia fields', () => {
  const stored = SEED_NOTES.map((n) =>
    n.id === 'note-vanilla'
      ? { ...n, archived: true, intensity: 5, origin: 'Madagaskar Edit', bestPairings: ['note-bergamot'] }
      : n,
  )
  const hydrated = hydrateNotes(roundTrip(stored))
  const vanilla = hydrated.find((n) => n.id === 'note-vanilla')
  assert.equal(vanilla.archived, true)
  assert.equal(vanilla.intensity, 5)
  assert.equal(vanilla.origin, 'Madagaskar Edit')
  assert.deepEqual(vanilla.bestPairings, ['note-bergamot'])
  assert.equal(hydrated.find((n) => n.id === 'note-bergamot').archived, false)
  assert.deepEqual(hydrateNotes(roundTrip(hydrated)), hydrated)
})

test('base bottle pricing hydrates per size and drives calculateCustomPrice live', () => {
  const stored = PRICING_CONFIG.bottleSizes.map((b) => (b.sizeMl === 50 ? { ...b, basePrice: 90000 } : b))
  const sizes = hydrateBottleSizes(roundTrip(stored))
  assert.equal(sizes.length, 3)
  assert.equal(sizes.find((b) => b.sizeMl === 50).basePrice, 90000)
  assert.equal(
    sizes.find((b) => b.sizeMl === 30).basePrice,
    PRICING_CONFIG.bottleSizes.find((b) => b.sizeMl === 30).basePrice,
  )
  assert.equal(hydrateBottleSizes([{ sizeMl: 50, basePrice: -5 }]).find((b) => b.sizeMl === 50).basePrice,
    PRICING_CONFIG.bottleSizes.find((b) => b.sizeMl === 50).basePrice)

  const composition = {
    top: { noteId: 'note-bergamot', pct: 30 },
    middle: { noteId: 'note-green-tea', pct: 40 },
    base: { noteId: 'note-cedarwood', pct: 30 },
  }
  const base = calculateCustomPrice({ bottleSizeMl: 50, concentration: 'EDP', composition, notes: SEED_NOTES })
  const live = calculateCustomPrice({
    bottleSizeMl: 50,
    concentration: 'EDP',
    composition,
    notes: SEED_NOTES,
    bottleSizes: sizes,
  })
  const diff = 90000 - PRICING_CONFIG.bottleSizes.find((b) => b.sizeMl === 50).basePrice
  assert.equal(live.basePackagePrice, 90000)
  assert.ok(Math.abs(live.finalPrice - base.finalPrice - diff) <= 500)
})

test('hydrateShippingOptions keeps CRUD and archive, allows an empty list', () => {
  const stored = SHIPPING_OPTIONS.filter((s) => s.id !== 'sicepat-exp').map((s) =>
    s.id === 'jne-reg' ? { ...s, cost: 17000, active: false } : s.id === 'jnt-exp' ? { ...s, archived: true } : s,
  )
  const custom = { id: 'kurir-baru', courier: 'Kurir Baru', eta: '1 hari', cost: 20000 }
  const hydrated = hydrateShippingOptions(roundTrip([...stored, custom]))
  assert.equal(hydrated.some((s) => s.id === 'sicepat-exp'), false)
  assert.equal(hydrated.find((s) => s.id === 'jne-reg').cost, 17000)
  assert.equal(hydrated.find((s) => s.id === 'jne-reg').active, false)
  assert.equal(hydrated.find((s) => s.id === 'jnt-exp').archived, true)
  assert.equal(hydrated.find((s) => s.id === 'jnt-exp').active, false)
  assert.equal(hydrated.find((s) => s.id === 'kurir-baru').active, true)
  assert.deepEqual(hydrateShippingOptions([]), [])
  assert.equal(hydrateShippingOptions(null).length, SHIPPING_OPTIONS.length)
})

test('hydrateStorefront merges onto defaults and rejects bad values', () => {
  assert.deepEqual(hydrateStorefront(undefined), DEFAULT_STOREFRONT)
  const next = hydrateStorefront({
    announcement: { enabled: false, text: 'Libur Tahun Baru' },
    atelier: { title: 'Hak Istimewa' },
    freeShipping: { progressCopy: '', metCopy: 42 },
  })
  assert.equal(next.announcement.enabled, false)
  assert.equal(next.announcement.text, 'Libur Tahun Baru')
  assert.equal(next.atelier.title, 'Hak Istimewa')
  assert.equal(next.atelier.description, DEFAULT_STOREFRONT.atelier.description)
  assert.equal(next.freeShipping.progressCopy, DEFAULT_STOREFRONT.freeShipping.progressCopy)
  assert.equal(next.freeShipping.metCopy, DEFAULT_STOREFRONT.freeShipping.metCopy)
  assert.equal(fillCopy('Tambah {jumlah} ({kode})', { jumlah: 'Rp 5', kode: 'X' }), 'Tambah Rp 5 (X)')
})

test('hydrateCommunityBlends keeps moderation flags and user published recipes', () => {
  const stored = SEED_COMMUNITY_BLENDS.filter((b) => b.id !== SEED_COMMUNITY_BLENDS[2].id).map((b, i) =>
    i === 0 ? { ...b, hidden: true } : i === 1 ? { ...b, featured: true } : b,
  )
  const mine = { ...SEED_COMMUNITY_BLENDS[0], id: 'blend-user-1', name: 'Racikan Saya', creatorId: 'user-customer' }
  const hydrated = hydrateCommunityBlends(roundTrip([mine, ...stored]))
  assert.equal(hydrated.some((b) => b.id === SEED_COMMUNITY_BLENDS[2].id), false)
  assert.equal(hydrated.find((b) => b.id === SEED_COMMUNITY_BLENDS[0].id).hidden, true)
  assert.equal(hydrated.find((b) => b.id === SEED_COMMUNITY_BLENDS[1].id).featured, true)
  assert.equal(hydrated.find((b) => b.id === 'blend-user-1').hidden, false)
  assert.deepEqual(hydrateCommunityBlends(roundTrip(hydrated)), hydrated)
  assert.equal(hydrateCommunityBlends('x').length, SEED_COMMUNITY_BLENDS.length)
})

test('syncCartItems follows live products, pricing and moderation', () => {
  const product = PRODUCTS.find((p) => p.id === 'sahara-oud')
  const variant = product.variants.find((v) => v.sizeMl === 50)
  const signature = cartItem({
    cartItemId: 'sig-sahara-oud-50ml',
    productId: product.id,
    variantId: variant.id,
    name: product.name,
    slug: product.slug,
    concentration: product.concentration,
    unitPrice: variant.price,
  })
  const composition = {
    top: { noteId: 'note-bergamot', name: 'Bergamot', pct: 30 },
    middle: { noteId: 'note-green-tea', name: 'Green Tea', pct: 40 },
    base: { noteId: 'note-cedarwood', name: 'Cedarwood', pct: 30 },
  }
  const custom = cartItem({ cartItemId: 'c1', type: 'custom', name: 'Racikan', composition, unitPrice: 1 })
  const blend = SEED_COMMUNITY_BLENDS[0]
  const community = cartItem({ cartItemId: 'b1', type: 'community', name: 'Blend', blendId: blend.id, composition, unitPrice: 1 })
  const ctx = { products: PRODUCTS, notes: SEED_NOTES, bottleSizes: PRICING_CONFIG.bottleSizes, blends: SEED_COMMUNITY_BLENDS }

  // reprices stale custom/community items to the live engine price
  const fresh = syncCartItems([signature, custom, community], ctx)
  assert.equal(fresh.changed, true)
  assert.equal(fresh.removed.length, 0)
  assert.equal(fresh.items[1].unitPrice, fresh.items[2].unitPrice)
  assert.ok(fresh.items[1].unitPrice > 1)
  // idempotent
  assert.equal(syncCartItems(fresh.items, ctx).changed, false)

  // product price edit follows
  const edited = PRODUCTS.map((p) =>
    p.id === product.id
      ? { ...p, name: 'Baru', variants: p.variants.map((v) => (v.id === variant.id ? { ...v, price: 222000 } : v)) }
      : p,
  )
  const priced = syncCartItems([signature], { ...ctx, products: edited })
  assert.equal(priced.items[0].unitPrice, 222000)
  assert.equal(priced.items[0].name, 'Baru')

  // unpublished, archived, deleted or sold-out signature items are dropped
  for (const products of [
    PRODUCTS.map((p) => (p.id === product.id ? { ...p, published: false } : p)),
    PRODUCTS.filter((p) => p.id !== product.id),
    PRODUCTS.map((p) =>
      p.id === product.id ? { ...p, variants: p.variants.map((v) => ({ ...v, available: false })) } : p,
    ),
  ]) {
    const res = syncCartItems([signature], { ...ctx, products })
    assert.equal(res.items.length, 0)
    assert.deepEqual(res.removed, [product.name])
  }

  // hidden or deleted community recipes are dropped, custom items stay
  const hidden = syncCartItems([custom, community], {
    ...ctx,
    blends: SEED_COMMUNITY_BLENDS.map((b) => (b.id === blend.id ? { ...b, hidden: true } : b)),
  })
  assert.deepEqual(hidden.items.map((i) => i.cartItemId), ['c1'])
  assert.equal(syncCartItems([community], { ...ctx, blends: [] }).items.length, 0)

  // base bottle price change reprices custom items
  const pricier = syncCartItems(fresh.items, {
    ...ctx,
    bottleSizes: PRICING_CONFIG.bottleSizes.map((b) => (b.sizeMl === 50 ? { ...b, basePrice: b.basePrice + 20000 } : b)),
  })
  assert.ok(pricier.items[1].unitPrice >= fresh.items[1].unitPrice + 19500)
})

test('admin input validation and id helpers', () => {
  const okProduct = { name: 'Aroma Baru', brand: 'FG', variants: [{ sizeMl: 30, price: 100000 }], image: '' }
  assert.deepEqual(validateProductInput(okProduct), {})
  assert.ok(validateProductInput({ ...okProduct, name: ' ' }).name)
  assert.ok(validateProductInput({ ...okProduct, variants: [] }).variants)
  assert.ok(validateProductInput({ ...okProduct, variants: [{ sizeMl: 30, price: 0 }] }).variants)
  assert.ok(validateProductInput({ ...okProduct, image: 'javascript:alert(1)' }).image)
  assert.deepEqual(validateProductInput({ ...okProduct, image: 'images/catalog/perfume-studio.jpg' }), {})
  assert.deepEqual(validateProductInput({ ...okProduct, image: 'https://example.com/a.jpg' }), {})

  const okNote = { name: 'Bibit', pricePerMl: 5000, colorHex: '#C9B1BD', intensity: 3 }
  assert.deepEqual(validateNoteInput(okNote), {})
  assert.ok(validateNoteInput({ ...okNote, pricePerMl: 500 }).pricePerMl)
  assert.ok(validateNoteInput({ ...okNote, colorHex: 'merah' }).colorHex)
  assert.ok(validateNoteInput({ ...okNote, intensity: 9 }).intensity)

  assert.deepEqual(validateShippingInput({ courier: 'K', eta: '1 hari', cost: 0 }), {})
  assert.ok(validateShippingInput({ courier: '', eta: '1 hari', cost: 1 }).courier)
  assert.ok(validateShippingInput({ courier: 'K', eta: '', cost: 1 }).eta)
  assert.ok(validateShippingInput({ courier: 'K', eta: '1', cost: -1 }).cost)

  assert.equal(slugify('Mawar & Embun Pagi!'), 'mawar-dan-embun-pagi')
  assert.equal(uniqueId('mawar', ['mawar', 'mawar-2']), 'mawar-3')
  assert.equal(uniqueId('baru', ['mawar']), 'baru')
})

// ---------------------------------------------------------------------------
// Admin P2: action queue, per-domain reset, JSON export and import
// ---------------------------------------------------------------------------

const seedState = () => {
  const s = getSeedSnapshot()
  return {
    products: s.products,
    notes: s.notes,
    bottleSizes: s.bottleSizes,
    promoCodes: s.promoCodes,
    shippingOptions: s.shippingOptions,
    storefront: s.storefront,
    communityBlends: s.communityBlends,
    orders: s.orders,
  }
}

test('action queue lists what needs attention with tab and filter, urgent first', () => {
  const s = seedState()
  const clean = buildActionQueue(s)
  assert.equal(clean.some((q) => q.urgent), false)

  const busy = buildActionQueue({
    ...s,
    orders: s.orders.map((o, i) => (i === 0 ? { ...o, status: 'Paid' } : o)),
    notes: s.notes.map((n, i) => (i < 2 ? { ...n, inStock: false, archived: false } : n)),
    promoCodes: s.promoCodes.map((p, i) => (i === 0 ? { ...p, active: false } : p)),
    communityBlends: s.communityBlends.map((b, i) => (i === 0 ? { ...b, hidden: true } : b)),
    products: s.products.map((p, i) => (i === 0 ? { ...p, published: false } : p)),
    shippingOptions: s.shippingOptions.map((x) => ({ ...x, active: false })),
  })
  const byId = Object.fromEntries(busy.map((q) => [q.id, q]))
  assert.deepEqual(
    [byId['no-courier'].tab, byId['no-courier'].filter],
    ['promo-shipping', 'all'],
  )
  assert.deepEqual([byId['paid-orders'].tab, byId['paid-orders'].filter], ['orders', 'Paid'])
  assert.equal(byId['soldout-notes'].filter, 'soldout')
  assert.ok(byId['soldout-notes'].count >= 2)
  assert.deepEqual([byId['draft-products'].tab, byId['draft-products'].filter], ['catalog-products', 'draft'])
  assert.deepEqual([byId['inactive-promos'].tab, byId['inactive-promos'].filter], ['promo-codes', 'inactive'])
  assert.deepEqual([byId['hidden-blends'].tab, byId['hidden-blends'].filter], ['community', 'hidden'])
  assert.deepEqual(busy.slice(0, 2).map((q) => q.urgent), [true, true])
  assert.equal(busy.slice(2).every((q) => !q.urgent), true)

  // archived items never nag
  const quiet = buildActionQueue({
    ...s,
    notes: s.notes.map((n) => ({ ...n, inStock: false, archived: true })),
    promoCodes: s.promoCodes.map((p) => ({ ...p, active: false, archived: true })),
  })
  assert.equal(quiet.some((q) => q.id === 'soldout-notes' || q.id === 'inactive-promos'), false)
  assert.equal(pickFilter('Paid', ['all', 'Paid'], 'all'), 'Paid')
  assert.equal(pickFilter('nonsense', ['all', 'Paid'], 'all'), 'all')
  assert.equal(pickFilter(undefined, ['all', 'Paid'], 'all'), 'all')
})

test('per-domain reset returns exactly the seed for the keys that domain owns', () => {
  assert.deepEqual(RESET_DOMAINS.map((d) => d.key), ['products', 'notes', 'promos', 'shipping', 'storefront', 'community'])
  const seed = getSeedForImpact()
  const expected = {
    products: ['products'],
    notes: ['notes', 'bottleSizes'],
    promos: ['promoCodes'],
    shipping: ['shippingOptions'],
    storefront: ['storefront'],
    community: ['communityBlends'],
  }
  for (const domain of RESET_DOMAINS) {
    const fresh = getDomainSeed(domain.key)
    assert.deepEqual(Object.keys(fresh).sort(), [...expected[domain.key]].sort(), domain.key)
    for (const key of Object.keys(fresh)) assert.deepEqual(fresh[key], seed[key])
    const impact = domain.impact(seed)
    assert.ok(impact.length > 30)
    assert.doesNotMatch(impact, /[\u2014\u00B7]/)
  }
  assert.match(getDomainSeed('promos').promoCodes.map((p) => p.code).join(','), /FRESH15/)
  assert.match(RESET_DOMAINS[0].impact(seed), new RegExp(String(seed.products.length)))
  // independent copies: mutating a result never leaks into the next reset
  getDomainSeed('products').products[0].name = 'MUTATED'
  assert.notEqual(getDomainSeed('products').products[0].name, 'MUTATED')
})

test('JSON export round-trips through strict import validation', () => {
  const file = buildSnapshot(seedState(), new Date('2026-12-21T01:02:00Z'))
  assert.equal(file.app, SNAPSHOT_APP)
  assert.equal(file.version, 1)
  assert.match(snapshotFileName(new Date(2026, 11, 21, 8, 5)), /^fresh-and-go-admin-20261221-0805\.json$/)

  const checked = validateSnapshotText(JSON.stringify(file, null, 2))
  assert.equal(checked.ok, true)
  assert.deepEqual(checked.counts.map((c) => c.key).sort(), Object.keys(file.data).sort())
  assert.equal(checked.counts.find((c) => c.key === 'products').count, file.data.products.length)

  // second pass is stable
  const again = validateSnapshot(JSON.parse(JSON.stringify(buildSnapshot(checked.data))))
  assert.equal(again.ok, true)
  assert.deepEqual(again.data, checked.data)

  // edits survive: an edited promo and an archived product come back unchanged
  const edited = seedState()
  edited.promoCodes = edited.promoCodes.map((p) => (p.code === 'FRESH15' ? { ...p, value: 22 } : p))
  edited.products = edited.products.map((p, i) => (i === 0 ? { ...p, archived: true, published: false } : p))
  const roundtrip = validateSnapshotText(JSON.stringify(buildSnapshot(edited)))
  assert.equal(roundtrip.ok, true)
  assert.equal(roundtrip.data.promoCodes.find((p) => p.code === 'FRESH15').value, 22)
  assert.equal(roundtrip.data.products[0].archived, true)

  // a partial file only touches the domains it carries
  const partial = validateSnapshot({
    app: SNAPSHOT_APP,
    version: 1,
    data: { promoCodes: edited.promoCodes },
  })
  assert.equal(partial.ok, true)
  assert.deepEqual(Object.keys(partial.data), ['promoCodes'])
})

test('JSON import rejects invalid files with a clear reason and applies nothing', () => {
  const good = JSON.parse(JSON.stringify(buildSnapshot(seedState())))
  const reject = (mutate, pattern) => {
    const copy = JSON.parse(JSON.stringify(good))
    mutate(copy)
    const res = validateSnapshot(copy)
    assert.equal(res.ok, false, String(pattern))
    assert.match(res.errors.join(' | '), pattern)
  }

  assert.match(validateSnapshotText('').errors[0], /Tempel/)
  assert.match(validateSnapshotText('{not json').errors[0], /Bukan JSON/)
  assert.equal(validateSnapshotText('[]').ok, false)
  assert.equal(validateSnapshotText('x'.repeat(2_000_001)).ok, false)

  reject((f) => { f.app = 'lain' }, /penanda aplikasi/)
  reject((f) => { f.version = 2 }, /Versi file 2/)
  reject((f) => { delete f.data }, /"data"/)
  reject((f) => { f.data = {} }, /tidak berisi data/)
  reject((f) => { f.data.rahasia = [] }, /Kunci tidak dikenal: rahasia/)
  reject((f) => { f.data.promoCodes = 'x' }, /Kode promo: harus berupa daftar/)
  reject((f) => { f.data.promoCodes.push({ code: 'BAD', type: 'wat' }) }, /Kode promo: 1 entri tidak valid/)
  reject((f) => { f.data.promoCodes.push(f.data.promoCodes[0]) }, /Kode promo: 1 entri tidak valid atau duplikat/)
  reject((f) => { f.data.products[1].slug = f.data.products[0].slug }, /slug yang sama/)
  reject((f) => { f.data.products[0].variants = [] ; f.data.products[0].id = 'baru-x' }, /Parfum: 1 entri tidak valid/)
  reject((f) => { f.data.notes = [] }, /Bibit: daftar tidak boleh kosong/)
  reject((f) => { f.data.notes[0].layer = 'nope' }, /Bibit: 1 entri tidak valid/)
  reject((f) => { f.data.bottleSizes = f.data.bottleSizes.slice(0, 2) }, /30, 50, dan 100/)
  reject((f) => { f.data.bottleSizes[0].basePrice = 5 }, /minimal Rp 1\.000/)
  reject((f) => { f.data.shippingOptions[0].cost = -1 }, /Kurir: 1 entri tidak valid/)
  reject((f) => { f.data.communityBlends[0].composition = {} }, /Resep komunitas: 1 entri tidak valid/)
  reject((f) => { f.data.orders.push({ junk: true }) }, /Pesanan: 1 entri tidak valid/)
  reject((f) => { f.data.storefront = [] }, /Banner & teks/)
  reject((f) => { f.data.storefront.atelier = 'x' }, /Banner & teks/)

  // several problems are reported together
  const multi = JSON.parse(JSON.stringify(good))
  multi.data.notes = []
  multi.data.rahasia = 1
  assert.ok(validateSnapshot(multi).errors.length >= 2)

  // an empty list is a valid state for domains that may be emptied
  const emptied = validateSnapshot({ app: SNAPSHOT_APP, version: 1, data: { shippingOptions: [], promoCodes: [] } })
  assert.equal(emptied.ok, true)
  assert.deepEqual(emptied.data.shippingOptions, [])
})

test('customer receipt confirmation is allowed only when order is Shipped', () => {
  assert.equal(canCustomerConfirmReceived('Paid'), false)
  assert.equal(canCustomerConfirmReceived('Mixing in Lab'), false)
  assert.equal(canCustomerConfirmReceived('Quality Check'), false)
  assert.equal(canCustomerConfirmReceived('Shipped'), true)
  assert.equal(canCustomerConfirmReceived('Delivered'), false)
  assert.equal(canCustomerConfirmReceived('Cancelled'), false)
})

test('hydrateOrders preserves valid receipt proof fields and strips invalid values', () => {
  const validIso = '2026-12-22T11:30:00.000Z'
  const hydrated = hydrateOrders(
    [
      { orderId: 'FNG-OK', status: 'Delivered', items: [], receivedAt: validIso, receivedBy: 'customer' },
      { orderId: 'FNG-BAD', status: 'Delivered', items: [], receivedAt: 'not-a-date', receivedBy: 'courier' },
    ],
    [],
  )
  assert.equal(hydrated.length, 2)
  assert.equal(hydrated[0].receivedAt, validIso)
  assert.equal(hydrated[0].receivedBy, 'customer')
  assert.equal('receivedAt' in hydrated[1], false)
  assert.equal('receivedBy' in hydrated[1], false)
})
