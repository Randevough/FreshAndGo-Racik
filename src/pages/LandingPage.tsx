import { useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { ArrowUpRightIcon } from '@phosphor-icons/react/dist/csr/ArrowUpRight'
import { BookOpenTextIcon } from '@phosphor-icons/react/dist/csr/BookOpenText'
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check'
import { CopyIcon } from '@phosphor-icons/react/dist/csr/Copy'
import { FlaskIcon } from '@phosphor-icons/react/dist/csr/Flask'
import { HeartIcon } from '@phosphor-icons/react/dist/csr/Heart'
import { ShoppingBagIcon } from '@phosphor-icons/react/dist/csr/ShoppingBag'
import { useStoreData } from '../store/storeData'
import { HERO_ATELIER_IMG } from '../lib/media'
import { MASK_REVEAL, SILK_EASE } from '../lib/motion'
import { calculateCustomPrice, formatRupiah, getNoteById } from '../lib/scentPricing'
import ProductCard from '../components/ProductCard'
import '../components/landing-fng.css'

const revealProps = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
}

const OCCASION_CARDS = [
  {
    index: '01',
    key: 'Office',
    eyebrow: 'CLEAN & TAILORED',
    title: 'Daily & Office',
    desc: 'Wangi segar teh hijau, iris, dan kayu kering yang rapi dan aman untuk ruang ber-AC.',
    dots: ['#84A98C', '#C9B1BD', '#9C7A54'],
    to: '/katalog?occasion=Office',
  },
  {
    index: '02',
    key: 'Date Night',
    eyebrow: 'WARM & MAGNETIC',
    title: 'Date Night',
    desc: 'Perpaduan kopi panggang, vanila Madagaskar, dan rempah hangat yang intim dan memikat.',
    dots: ['#4A2C2A', '#E6C79C', '#B5654D'],
    to: '/katalog?occasion=Date+Night',
  },
  {
    index: '03',
    key: 'Formal',
    eyebrow: 'BOLD & TIMELESS',
    title: 'Formal & Gala',
    desc: 'Oud, saffron, dan cendana berkonsentrasi tinggi dengan jejak aroma tahan hingga 12 jam.',
    dots: ['#3D2B1F', '#C87D32', '#A68A64'],
    to: '/katalog?occasion=Formal',
  },
  {
    index: '04',
    key: 'Sport / Outdoor',
    eyebrow: 'CRISP & ENERGIZING',
    title: 'Sport & Tropis',
    desc: 'Citrus yuzu, mint dingin, dan angin laut yang tetap ringan di bawah terik matahari.',
    dots: ['#E9C46A', '#7FB3A8', '#89B0AE'],
    to: '/katalog?occasion=Sport+%2F+Outdoor',
  },
] as const

const ATELIER_PRIVILEGES = [
  {
    id: 'first-order',
    tier: 'PRIVILEGE 01',
    tag: 'Pembelian Pertama',
    title: 'Diskon 15% Racikan Pertama',
    benefit: 'Potongan 15% hingga Rp 50.000 untuk transaksi pertamamu di Atelier.',
    requirement: 'Khusus pembelian pertama, min. transaksi Rp 150.000 (maks. Rp 50.000).',
    code: 'FRESH15',
    primary: true,
  },
  {
    id: 'bundle-duo',
    tier: 'PRIVILEGE 02',
    tag: 'Paket Bundle',
    title: 'Hemat Rp 35.000 Paket Duo',
    benefit: 'Potongan langsung Rp 35.000 untuk paduan dua aroma Signature atau Custom.',
    requirement: 'Berlaku untuk pembelian min. 2 botol atau min. transaksi Rp 250.000.',
    code: 'BUNDLE2',
    primary: false,
  },
  {
    id: 'free-shipping',
    tier: 'PRIVILEGE 03',
    tag: 'Gratis Ongkir Atelier',
    title: 'Bebas Ongkir Seluruh Indonesia',
    benefit: 'Subsidi pengiriman hingga Rp 25.000 dengan kemasan pelindung khusus.',
    requirement: 'Pengiriman reguler seluruh Indonesia, min. transaksi Rp 300.000.',
    code: 'ONGKIRFREE',
    primary: false,
  },
] as const

export default function LandingPage() {
  const { products, communityBlends, notes } = useStoreData()
  const [heroImgFailed, setHeroImgFailed] = useState(false)
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({})
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  const topBlends = [...communityBlends]
    .sort((a, b) => b.purchaseCount * 2 + b.likes - (a.purchaseCount * 2 + a.likes))
    .slice(0, 3)

  const spotlightBlend = topBlends[0]
  const featuredProducts = products.filter((p) => p.published).slice(0, 4)
  const featuredNotes = ['note-bergamot', 'note-espresso', 'note-sandalwood']
    .map((id) => getNoteById(notes, id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n))

  const togglePrivilege = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleCopyPrivilegeCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopiedCode(code)
    window.setTimeout(() => {
      setCopiedCode((curr) => (curr === code ? null : curr))
    }, 1800)
  }

  return (
    <div className="landing-page">
      {/* 2. Hero Editorial Luxury */}
      <div className="hero-surface">
        <div className="wrap">
          <section className="fng-hero-grid" aria-labelledby="hero-title">
            <div className="fng-hero-left">
              <span className="editorial-eyebrow">ATELIER PARFUM CUSTOM / JAKARTA</span>
              <m.h1
                id="hero-title"
                className="fng-hero-title"
                variants={MASK_REVEAL}
                initial="initial"
                animate="animate"
              >
                Racik Wangimu, Siap Melangkah.
              </m.h1>
              <p className="fng-hero-sub">
                Ciptakan parfum 3-layer custom di Scent Lab, atau pilih koleksi Signature
                ready-to-wear yang diracik segar per pesanan.
              </p>

              <div className="fng-hero-cta-group">
                <Link to="/scent-lab" className="btn btn-primary">
                  <FlaskIcon size={17} aria-hidden="true" />
                  Racik di Scent Lab
                  <ArrowRightIcon
                    className="arrow-motion arrow-right"
                    size={17}
                    aria-hidden="true"
                  />
                </Link>
                <Link to="/katalog" className="text-link fng-hero-link">
                  Jelajahi Signature
                  <ArrowRightIcon
                    className="arrow-motion arrow-right"
                    size={16}
                    aria-hidden="true"
                  />
                </Link>
              </div>

              <div className="fng-hero-spec" aria-label="Spesifikasi Atelier">
                <span>{notes.length} Bibit</span>
                <span className="fng-spec-sep" aria-hidden="true">/</span>
                <span>Mulai Rp 106rb</span>
                <span className="fng-spec-sep" aria-hidden="true">/</span>
                <span>Diracik Segar</span>
              </div>
            </div>

            <figure className="fng-hero-stage">
              <div className="fng-hero-media-frame">
                {!heroImgFailed ? (
                  <m.img
                    src={HERO_ATELIER_IMG}
                    alt="Atelier parfum Fresh & Go dengan botol dan bahan aromatik"
                    width="1200"
                    height="1380"
                    fetchPriority="high"
                    decoding="async"
                    onError={() => setHeroImgFailed(true)}
                    initial={{ scale: 1.03, opacity: 0.92 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.65, ease: SILK_EASE }}
                  />
                ) : (
                  <div className="fng-hero-fallback">
                    <span className="editorial-eyebrow">FRESH &amp; GO ATELIER</span>
                    <strong>Custom 3-Layer Perfume Lab</strong>
                  </div>
                )}

                {spotlightBlend && (
                  <div className="fng-hero-glass-pill">
                    <div className="fng-hero-glass-meta">
                      <span className="fng-hero-glass-dots" aria-hidden="true">
                        {[
                          spotlightBlend.composition.top.noteId,
                          spotlightBlend.composition.middle.noteId,
                          spotlightBlend.composition.base.noteId,
                        ].map((id) => {
                          const n = getNoteById(notes, id)
                          return (
                            <span
                              key={id}
                              className="note-dot"
                              style={{ backgroundColor: n?.colorHex ?? '#111210' }}
                            />
                          )
                        })}
                      </span>
                      <strong className="fng-hero-glass-name">{spotlightBlend.name}</strong>
                    </div>
                    <Link
                      to={`/scent-lab?remix=${spotlightBlend.id}`}
                      className="fng-hero-glass-remix"
                    >
                      Remix
                      <ArrowRightIcon
                        className="arrow-motion arrow-right"
                        size={14}
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                )}
              </div>
            </figure>
          </section>
        </div>
      </div>

      {/* 3. Pilih Aroma Sesuai Momen */}
      <section className="section fng-occasion-band" aria-labelledby="occasion-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="occasion-title">Pilih aroma sesuai momen</h2>
              <p>Mulai dari suasana yang ingin kamu bangun, langsung lihat rekomendasi yang pas.</p>
            </div>
            <Link to="/katalog" className="text-link">
              Buka Katalog{' '}
              <ArrowUpRightIcon
                className="arrow-motion arrow-up-right"
                size={18}
                aria-hidden="true"
              />
            </Link>
          </div>
          <div className="fng-occasion-grid">
            {OCCASION_CARDS.map((card, idx) => (
              <m.div
                key={card.key}
                {...revealProps}
                transition={{ duration: 0.26, delay: idx * 0.045, ease: SILK_EASE }}
              >
                <Link to={card.to} className="fng-occasion-card">
                  <div className="fng-occasion-top">
                    <span className="fng-occasion-index tabular-nums">{card.index}</span>
                    <span className="fng-occasion-dots" aria-hidden="true">
                      {card.dots.map((hex) => (
                        <span
                          key={hex}
                          className="note-dot"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                  </div>
                  <span className="editorial-eyebrow">{card.eyebrow}</span>
                  <h3>{card.title}</h3>
                  <p>{card.desc}</p>
                  <span className="fng-occasion-cta">
                    Lihat koleksi{' '}
                    <ArrowRightIcon
                      className="arrow-motion arrow-right"
                      size={14}
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </m.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Signature Collection */}
      <section className="section fng-steps-band" aria-labelledby="signature-preview-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="signature-preview-title">Signature Collection</h2>
              <p>Parfum ready-to-wear kurasi Fresh &amp; Go dalam botol 30 ml, 50 ml, dan 100 ml.</p>
            </div>
            <Link to="/katalog" className="text-link">
              Lihat semua {products.filter((p) => p.published).length} aroma{' '}
              <ArrowUpRightIcon
                className="arrow-motion arrow-up-right"
                size={18}
                aria-hidden="true"
              />
            </Link>
          </div>
          <div className="product-grid">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Kenali 30 Bibit di Scentpedia */}
      <section className="section" aria-labelledby="scentpedia-feature-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="scentpedia-feature-title">Kenali {notes.length} bibit di Scentpedia</h2>
              <p>
                Pahami asal bahan, analogi aroma sehari-hari, hingga takaran ideal sebelum mulai
                meracik parfum custom.
              </p>
            </div>
            <Link to="/scentpedia" className="btn btn-secondary">
              <BookOpenTextIcon size={17} aria-hidden="true" />
              Buka Scentpedia
            </Link>
          </div>
          <div className="fng-scent-grid">
            {featuredNotes.map((note, idx) => (
              <m.article
                key={note.id}
                className="fng-scent-teaser-card"
                {...revealProps}
                transition={{ duration: 0.28, delay: idx * 0.055, ease: SILK_EASE }}
              >
                <div className="fng-scent-teaser-head">
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <span
                      className="note-dot"
                      style={{ backgroundColor: note.colorHex, width: 10, height: 10 }}
                      aria-hidden="true"
                    />
                    <strong className="text-base truncate">{note.name}</strong>
                  </span>
                  <span className="editorial-eyebrow shrink-0">{note.layer} note</span>
                </div>
                {note.origin && (
                  <span className="fng-scent-origin">{note.origin}</span>
                )}
                <p className="text-sm text-muted">
                  {note.smellsLike ?? note.shortVibe}
                </p>
                <div className="fng-scent-teaser-foot">
                  <span className="text-xs text-muted">{note.family}</span>
                  <Link to={`/scent-lab?addNote=${note.id}`} className="text-link text-xs">
                    Racik note ini{' '}
                    <ArrowRightIcon
                      className="arrow-motion arrow-right"
                      size={13}
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </m.article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Top Community Blends */}
      <section className="section fng-steps-band" aria-labelledby="community-highlight-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="community-highlight-title">Top Community Blends</h2>
              <p>Racikan paling populer dari para kreator, siap 1-Click Buy atau Remix Formula.</p>
            </div>
            <Link to="/community" className="text-link">
              Jelajahi Community Vault{' '}
              <ArrowUpRightIcon
                className="arrow-motion arrow-up-right"
                size={18}
                aria-hidden="true"
              />
            </Link>
          </div>
          <div className="fng-community-grid">
            {topBlends.map((blend, idx) => {
              const topNote = getNoteById(notes, blend.composition.top.noteId)
              const midNote = getNoteById(notes, blend.composition.middle.noteId)
              const baseNote = getNoteById(notes, blend.composition.base.noteId)
              const price = calculateCustomPrice({
                bottleSizeMl: blend.recommendedSize,
                concentration: blend.recommendedConcentration,
                composition: blend.composition,
                notes,
              }).finalPrice

              return (
                <m.article
                  key={blend.id}
                  className="fng-blend-preview"
                  {...revealProps}
                  transition={{ duration: 0.28, delay: idx * 0.055, ease: SILK_EASE }}
                >
                  <div className="fng-blend-meta">
                    <span>{blend.creatorHandle}</span>
                    <span className="editorial-eyebrow">{blend.occasion}</span>
                  </div>
                  <h3 className="text-xl">{blend.name}</h3>
                  <div className="fng-ratio-bar" aria-label="Proporsi 3 layer aroma">
                    <div
                      style={{
                        width: `${blend.composition.top.pct}%`,
                        backgroundColor: topNote?.colorHex ?? 'var(--color-line-strong)',
                      }}
                    />
                    <div
                      style={{
                        width: `${blend.composition.middle.pct}%`,
                        backgroundColor: midNote?.colorHex ?? 'var(--color-line-strong)',
                      }}
                    />
                    <div
                      style={{
                        width: `${blend.composition.base.pct}%`,
                        backgroundColor: baseNote?.colorHex ?? 'var(--color-line-strong)',
                      }}
                    />
                  </div>
                  <div className="fng-note-chips">
                    <span className="fng-note-chip">
                      {blend.composition.top.pct}% {topNote?.name ?? blend.composition.top.noteId}
                    </span>
                    <span className="fng-note-chip">
                      {blend.composition.middle.pct}%{' '}
                      {midNote?.name ?? blend.composition.middle.noteId}
                    </span>
                    <span className="fng-note-chip">
                      {blend.composition.base.pct}% {baseNote?.name ?? blend.composition.base.noteId}
                    </span>
                  </div>
                  <p className="text-sm text-muted line-clamp-2">{blend.description}</p>
                  <div className="fng-blend-foot">
                    <div>
                      <strong className="block">{formatRupiah(price)}</strong>
                      <span className="text-xs text-muted">
                        {blend.recommendedSize} ml / {blend.recommendedConcentration}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <HeartIcon size={14} aria-hidden="true" /> {blend.likes}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ShoppingBagIcon size={14} aria-hidden="true" /> {blend.purchaseCount}x
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-1">
                    <Link to="/community" className="btn btn-primary flex-1">
                      Lihat di Vault
                    </Link>
                    <Link
                      to={`/scent-lab?remix=${blend.id}`}
                      className="btn btn-secondary flex-1"
                    >
                      Remix
                    </Link>
                  </div>
                </m.article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 7. Penawaran Atelier (Progressive-Reveal Privileges) */}
      <section className="section fng-privileges-band" aria-labelledby="privileges-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="editorial-eyebrow block mb-1.5">ATELIER PRIVILEGES</span>
              <h2 id="privileges-title">Penawaran Atelier</h2>
              <p>
                Hak istimewa terkurasi untuk klien baru, koleksi duo, hingga pengiriman penuh
                perlindungan. Buka detail untuk melihat syarat dan kode privilege.
              </p>
            </div>
          </div>

          <div className="fng-privileges-grid">
            {ATELIER_PRIVILEGES.map((item, idx) => {
              const isOpen = Boolean(revealedIds[item.id])
              const isCopied = copiedCode === item.code

              return (
                <m.article
                  key={item.id}
                  className={`fng-privilege-card ${item.primary ? 'is-primary' : ''}`}
                  {...revealProps}
                  transition={{ duration: 0.28, delay: idx * 0.055, ease: SILK_EASE }}
                >
                  <div className="fng-privilege-head">
                    <span className="fng-privilege-tier">{item.tier}</span>
                    <span className="fng-privilege-tag">{item.tag}</span>
                  </div>

                  <h3>{item.title}</h3>
                  <p className="fng-privilege-benefit">{item.benefit}</p>
                  <p className="fng-privilege-req">{item.requirement}</p>

                  <div className="fng-privilege-footer">
                    <button
                      type="button"
                      className={`fng-privilege-toggle ${isOpen ? 'is-open' : ''}`}
                      aria-expanded={isOpen}
                      onClick={() => togglePrivilege(item.id)}
                    >
                      <span>{isOpen ? 'Tutup Detail' : 'Lihat Kode & Syarat'}</span>
                      <ArrowRightIcon
                        className="arrow-motion arrow-right"
                        size={14}
                        aria-hidden="true"
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <m.div
                          key={`${item.id}-reveal`}
                          className="fng-privilege-reveal-wrap"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: SILK_EASE }}
                        >
                          <div className="fng-privilege-reveal">
                            <span className="fng-privilege-code">{item.code}</span>
                            <button
                              type="button"
                              className="fng-privilege-copy"
                              onClick={() => handleCopyPrivilegeCode(item.code)}
                              aria-label={`Salin kode ${item.code}`}
                            >
                              {isCopied ? (
                                <>
                                  <CheckIcon size={13} weight="bold" aria-hidden="true" />
                                  <span>Tersalin</span>
                                </>
                              ) : (
                                <>
                                  <CopyIcon size={13} aria-hidden="true" />
                                  <span>Salin Kode</span>
                                </>
                              )}
                            </button>
                          </div>
                        </m.div>
                      )}
                    </AnimatePresence>
                  </div>
                </m.article>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
