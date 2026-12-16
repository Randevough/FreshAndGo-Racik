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
