import { useState } from 'react'
import { m } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { ArrowUpRightIcon } from '@phosphor-icons/react/dist/csr/ArrowUpRight'
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { FlaskIcon } from '@phosphor-icons/react/dist/csr/Flask'
import { HeartIcon } from '@phosphor-icons/react/dist/csr/Heart'
import { ShoppingBagIcon } from '@phosphor-icons/react/dist/csr/ShoppingBag'
import { BookOpenTextIcon } from '@phosphor-icons/react/dist/csr/BookOpenText'
import { useStoreData } from '../store/storeData'
import { assetUrl } from '../lib/assets'
import { MASK_REVEAL, SILK_EASE } from '../lib/motion'
import { calculateCustomPrice, formatRupiah, getNoteById } from '../lib/scentPricing'
import ProductCard from '../components/ProductCard'
import '../components/landing-fng.css'

const heroSearchUrl = (value: string) => `/katalog?q=${encodeURIComponent(value.trim())}`

const revealProps = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
}

export default function LandingPage() {
  const { products, communityBlends, notes, promoCodes } = useStoreData()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const topBlends = [...communityBlends]
    .sort((a, b) => b.purchaseCount * 2 + b.likes - (a.purchaseCount * 2 + a.likes))
    .slice(0, 3)

  const featuredProducts = products.filter((p) => p.published).slice(0, 4)
  const activePromos = promoCodes.filter((p) => p.active).slice(0, 3)

  return (
    <div className="landing-page">
      <div className="hero-surface">
        <div className="wrap">
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <m.h1
                id="hero-title"
                variants={MASK_REVEAL}
                initial="initial"
                animate="animate"
              >
                Racik Wangimu, Siap Melangkah.
              </m.h1>
              <p>
                Ciptakan parfum 3-layer custom di Scent Lab, pilih racikan favorit komunitas di
                Community Vault, atau bawa pulang koleksi Signature ready-to-wear.
              </p>
            </div>
            <div className="hero-primary fng-hero-cta-group">
              <Link to="/scent-lab" className="btn btn-primary">
                <FlaskIcon size={18} aria-hidden="true" />
                Racik di Scent Lab
                <ArrowRightIcon className="arrow-motion arrow-right" size={18} aria-hidden="true" />
              </Link>
              <Link to="/katalog" className="btn btn-secondary">
                Signature Collection
              </Link>
            </div>
            <figure className="hero-media">
              <div className="fng-hero-media-frame">
                <m.img
                  src={assetUrl('images/hero_atelier.webp')}
                  alt="Atelier parfum Fresh & Go dengan botol dan bahan aromatik"
                  width="1200"
                  height="896"
                  fetchPriority="high"
                  decoding="async"
                  initial={{ scale: 1.04, opacity: 0.92 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.7, ease: SILK_EASE }}
                />
              </div>
              <figcaption className="hero-wholesale-badge">
                <strong>Scent Lab 3-Layer</strong>
                <span>Top / Middle / Base Notes auto-normalize 100%</span>
              </figcaption>
            </figure>
            <div className="hero-engagement">
              <p className="hero-rule">
                Mulai Rp 106.500 dengan 18 bibit parfum pilihan (Essential, Artisan, Reserve)
                <br />
                Publish racikanmu &amp; dapatkan Creator Credit Rp 10.000 per botol terjual
              </p>
              <form
                id="hero-search-form"
                className="hero-search"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault()
                  navigate(heroSearchUrl(query))
                }}
              >
                <label htmlFor="hero-search" className="sr-only">
                  Cari aroma di koleksi Signature
                </label>
                <input
                  id="hero-search"
                  type="search"
                  placeholder="Cari aroma Signature, misalnya oud, melati, atau kopi"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button aria-label="Cari aroma">
                  <MagnifyingGlassIcon size={22} weight="bold" aria-hidden="true" />
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>

      {/* How Scent Lab Works */}
      <section className="section fng-steps-band" aria-labelledby="how-it-works-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="how-it-works-title">Cara kerja Scent Lab</h2>
              <p>Dirancang simpel untuk pemula tanpa ribet menghitung mililiter secara manual.</p>
            </div>
            <Link to="/scent-lab" className="text-link">
              Coba Scent Lab <ArrowUpRightIcon size={18} aria-hidden="true" />
            </Link>
          </div>
          <div className="fng-steps-grid">
            {[
              {
                num: '1',
                title: 'Pilih 3-Layer Notes',
                desc: 'Padukan 1 Top Note (opening), 1 Middle Note (karakter utama), dan 1 Base Note (penutup tahan lama) dari 18 bibit pilihan.',
              },
              {
                num: '2',
                title: 'Atur Rasio & Label Botol',
                desc: 'Geser slider persentase yang otomatis terkunci di 100%, pilih ukuran 30/50/100 ml serta konsentrasi EDT, EDP, atau Extrait, lalu tulis nama di label botol.',
              },
              {
                num: '3',
                title: 'Pesan atau Publish ke Community',
                desc: 'Checkout langsung atau bagikan ke Community Vault. Tiap kali orang lain membeli racikanmu, kamu dapat +Rp 10.000 Creator Credit.',
              },
            ].map((step, idx) => (
              <m.article
                key={step.num}
                className="fng-step-card"
                {...revealProps}
                transition={{ duration: 0.28, delay: idx * 0.055, ease: SILK_EASE }}
              >
                <span className="fng-step-num">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </m.article>
            ))}
          </div>
        </div>
      </section>

      {/* Top Community Blends */}
      <section className="section" aria-labelledby="community-highlight-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="community-highlight-title">Top Community Blends</h2>
              <p>Racikan paling populer dari para kreator, siap 1-Click Buy atau Remix Formula.</p>
            </div>
            <Link to="/community" className="text-link">
              Jelajahi Community Vault <ArrowUpRightIcon size={18} aria-hidden="true" />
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
                        <ShoppingBagIcon size={14} aria-hidden="true" /> {blend.purchaseCount}×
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

      {/* Signature Collection Preview */}
      <section className="section" aria-labelledby="signature-preview-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="signature-preview-title">Signature Collection</h2>
              <p>Parfum ready-to-wear kurasi Fresh &amp; Go dalam botol 30 ml, 50 ml, dan 100 ml.</p>
            </div>
            <Link to="/katalog" className="text-link">
              Lihat semua 12 aroma <ArrowUpRightIcon size={18} aria-hidden="true" />
            </Link>
          </div>
          <div className="product-grid">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Promo & Scentpedia Banner */}
      <section className="section fng-promo-strip" aria-labelledby="promo-strip-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="promo-strip-title">Promo aktif &amp; belajar aroma di Scentpedia</h2>
              <p>Gunakan kode promo di Checkout atau pelajari 18 notes parfum sebelum meracik.</p>
            </div>
            <Link to="/scentpedia" className="btn btn-secondary">
              <BookOpenTextIcon size={18} aria-hidden="true" />
              Buka Scentpedia
            </Link>
          </div>
          <div className="fng-promo-grid">
            {activePromos.map((promo, idx) => (
              <m.article
                key={promo.code}
                className="fng-promo-card"
                {...revealProps}
                transition={{ duration: 0.28, delay: idx * 0.055, ease: SILK_EASE }}
              >
                <span className="fng-promo-code">{promo.code}</span>
                <p className="text-sm text-muted">{promo.description}</p>
              </m.article>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}