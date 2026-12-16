import { useEffect, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Link, useSearchParams } from 'react-router-dom'
import { MagnifyingGlassIcon as Search } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { SlidersHorizontalIcon as SlidersHorizontal } from '@phosphor-icons/react/dist/csr/SlidersHorizontal'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown'
import { CaretLeftIcon as CaretLeft } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { CaretRightIcon as CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight'
import { XIcon as X } from '@phosphor-icons/react/dist/csr/X'
import { FlaskIcon as Flask } from '@phosphor-icons/react/dist/csr/Flask'
import { ArrowRightIcon as ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { useStoreData } from '../store/storeData'
import { useNow } from '../lib/useNow'
import { CONCENTRATION_LIST, GENDER_LIST, OCCASION_LIST, SCENT_FAMILIES } from '../data/products'
import { getStartingVariant, getVariantPrice } from '../lib/pricing'
import { SILK_EASE } from '../lib/motion'
import ProductCard from '../components/ProductCard'
import { Button, EmptyState } from '../components/ui'
import '../components/catalog/catalog.css'

const FILTER_LABELS: Record<string, string> = {
  family: 'Scent Family',
  occasion: 'Occasion',
  concentration: 'Konsentrasi',
  gender: 'Gender',
  size: 'Ukuran Botol',
}

const DEFAULT_PER_PAGE = 6

export default function CatalogPage() {
  const { products } = useStoreData()
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const query = params.get('q') || ''
  const perPageParam = Number(params.get('perPage'))
  const perPage = perPageParam === 12 ? 12 : DEFAULT_PER_PAGE
  const rawPage = Number(params.get('page')) || 1

  const publicProducts = products.filter((p) => p.published)

  const options: Record<string, string[]> = {
    family: [...SCENT_FAMILIES],
    occasion: [...OCCASION_LIST],
    concentration: [...CONCENTRATION_LIST],
    gender: [...GENDER_LIST],
    size: ['30', '50', '100'],
  }

  const update = (key: string, value: string, resetPage = true) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (resetPage && key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const active = Object.keys(FILTER_LABELS).filter((key) => params.has(key))
  const resetAll = () => setParams(new URLSearchParams(), { replace: true })
  const resetFilters = () => {
    const next = new URLSearchParams(params)
    Object.keys(FILTER_LABELS).forEach((key) => next.delete(key))
    next.delete('page')
    setParams(next, { replace: true })
  }

  const price = (p: (typeof products)[number]) => {
    const v = getStartingVariant(p, now)
    return v ? getVariantPrice(v, now) : Infinity
  }

  const filtered = publicProducts
    .filter((p) => {
      const haystack = `${p.name} ${p.desc} ${p.family} ${p.notes.top} ${p.notes.middle} ${p.notes.base}`
      const matchesQuery = haystack
        .toLocaleLowerCase('id')
        .includes(query.trim().toLocaleLowerCase('id'))

      return (
        matchesQuery &&
        (!params.get('family') || p.family === params.get('family')) &&
        (!params.get('occasion') || p.occasions.includes(params.get('occasion') as never)) &&
        (!params.get('concentration') || p.concentration === params.get('concentration')) &&
        (!params.get('gender') || p.gender === params.get('gender')) &&
        (!params.get('size') ||
          p.variants.some((v) => v.sizeMl === Number(params.get('size')) && v.available))
      )
    })
    .sort((a, b) => {
      const sort = params.get('sort') || 'latest'
      if (sort === 'price-asc' || sort === 'price-desc') {
        if (!Number.isFinite(price(a))) return Number.isFinite(price(b)) ? 1 : 0
        if (!Number.isFinite(price(b))) return -1
        return sort === 'price-asc' ? price(a) - price(b) : price(b) - price(a)
      }
      if (sort === 'best') {
        return (
          Number(b.badges.includes('best')) - Number(a.badges.includes('best')) ||
          Date.parse(b.createdAt) - Date.parse(a.createdAt)
        )
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt)
    })

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const currentPage = Math.min(Math.max(1, rawPage), totalPages)
  const startIndex = (currentPage - 1) * perPage
  const pageItems = filtered.slice(startIndex, startIndex + perPage)

  useEffect(() => {
    if (rawPage > totalPages) {
      update('page', String(totalPages), false)
    }
  }, [rawPage, totalPages])

  const goToPage = (page: number) => {
    const safePage = Math.min(Math.max(1, page), totalPages)
    update('page', safePage === 1 ? '' : String(safePage), false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const valueLabel = (key: string, value: string) => (key === 'size' ? `${value} ml` : value)

  return (
    <section className="wrap page-section catalog-page">
      <div className="catalog-heading">
        <div>
          <h1>Signature Collection</h1>
          <p>
            {publicProducts.length} parfum ready-to-wear kurasi Fresh &amp; Go dalam ukuran 30 ml,
            50 ml, dan 100 ml.
          </p>
        </div>
        <Link to="/scent-lab" className="catalog-lab-strip">
          <Flask size={18} aria-hidden="true" />
          <span>Mau racik aroma custom 3-layer sendiri?</span>
          <strong>
            Scent Lab <ArrowRight className="arrow-motion arrow-right" size={14} aria-hidden="true" />
          </strong>
        </Link>
      </div>

      {/* Unified Single-Row Toolbar + Collapsible Filter Drawer */}
      <div className="catalog-toolbar-card">
        <div className="catalog-toolbar-row">
          <div className="catalog-search-input">
            <label className="sr-only" htmlFor="catalog-search">
              Cari produk Signature
            </label>
            <Search size={17} aria-hidden="true" />
            <input
              className="input"
              id="catalog-search"
              type="search"
              placeholder="Cari nama, family, atau note aroma..."
              value={query}
              onChange={(e) => update('q', e.target.value)}
            />
          </div>

          <div className="catalog-toolbar-actions">
            <button
              type="button"
              className="btn btn-secondary catalog-filter-btn"
              aria-expanded={drawerOpen}
              aria-controls="catalog-filter-drawer"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span>Filter{active.length ? ` (${active.length})` : ''}</span>
              <CaretDown
                size={14}
                aria-hidden="true"
                className={drawerOpen ? 'rotate-180 transition-transform' : 'transition-transform'}
              />
            </button>

            <div className="catalog-sort">
              <label htmlFor="catalog-sort">Urutkan</label>
              <select
                id="catalog-sort"
                value={
                  ['price-asc', 'price-desc', 'best'].includes(params.get('sort') || '')
                    ? params.get('sort')!
                    : 'latest'
                }
                onChange={(e) => update('sort', e.target.value)}
              >
                <option value="latest">Terbaru</option>
                <option value="best">Best seller</option>
                <option value="price-asc">Harga terendah</option>
                <option value="price-desc">Harga tertinggi</option>
              </select>
            </div>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {drawerOpen && (
            <m.div
              id="catalog-filter-drawer"
              className="catalog-filter-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: SILK_EASE }}
            >
              <div className="catalog-filter-drawer-inner">
                {Object.entries(FILTER_LABELS).map(([key, label]) => (
                  <div className="catalog-drawer-group" key={key}>
                    <span className="editorial-eyebrow">{label}</span>
                    <div className="catalog-chip-list" role="group" aria-label={`Filter ${label}`}>
                      <button
                        type="button"
                        className="filter-chip"
                        aria-pressed={!params.get(key)}
                        onClick={() => update(key, '')}
                      >
                        Semua
                      </button>
                      {options[key].map((val) => {
                        const isSelected = params.get(key) === val
                        return (
                          <button
                            key={val}
                            type="button"
                            className="filter-chip"
                            aria-pressed={isSelected}
                            onClick={() => update(key, isSelected ? '' : val)}
                          >
                            {valueLabel(key, val)}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </m.div>
          )}
        </AnimatePresence>

        {active.length > 0 && (
          <div className="catalog-active-filters" aria-label="Filter aktif">
            {active.map((key) => (
              <button
                key={key}
                type="button"
                className="catalog-active-chip"
                onClick={() => update(key, '')}
                aria-label={`Hapus filter ${FILTER_LABELS[key]} ${params.get(key)}`}
              >
                <span>
                  {FILTER_LABELS[key]}: {valueLabel(key, params.get(key)!)}
                </span>
                <X aria-hidden="true" size={13} />
              </button>
            ))}
            <button type="button" className="catalog-reset-btn" onClick={resetFilters}>
              Reset semua
            </button>
          </div>
        )}
      </div>

      {/* Results Summary + Per Page Switcher */}
      <div className="catalog-results-bar">
        <p aria-live="polite" className="catalog-result-count tabular-nums">
          {filtered.length > 0
            ? `Menampilkan ${startIndex + 1}-${Math.min(startIndex + perPage, filtered.length)} dari ${filtered.length} parfum`
            : '0 parfum ditemukan'}
        </p>

        <div className="catalog-per-page" role="group" aria-label="Jumlah tampil per halaman">
          <span>Tampil:</span>
          {[6, 12].map((size) => (
            <button
              key={size}
              type="button"
              className="catalog-per-page-btn tabular-nums"
              aria-pressed={perPage === size}
              onClick={() => update('perPage', size === DEFAULT_PER_PAGE ? '' : String(size))}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {pageItems.length > 0 ? (
        <>
          <div className="product-grid catalog-product-grid">
            {pageItems.map((p, idx) => (
              <ProductCard key={p.id} product={p} catalog index={idx} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="catalog-pagination" aria-label="Navigasi halaman katalog">
              <button
                type="button"
                className="btn btn-secondary catalog-page-nav"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
              >
                <CaretLeft size={15} aria-hidden="true" />
                Sebelumnya
              </button>

              <div className="catalog-page-numbers">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    className="catalog-page-num tabular-nums"
                    aria-current={pageNum === currentPage ? 'page' : undefined}
                    onClick={() => goToPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn btn-secondary catalog-page-nav"
                disabled={currentPage >= totalPages}
                onClick={() => goToPage(currentPage + 1)}
              >
                Berikutnya
                <CaretRight size={15} aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      ) : (
        <EmptyState title="Belum ada parfum yang cocok">
          <p>
            {query
              ? `Tidak ada hasil untuk "${query}" dengan pilihan filter saat ini.`
              : 'Coba ubah pilihan filter untuk melihat aroma Signature lainnya.'}
          </p>
          <Button className="mt-6" onClick={resetAll}>
            Reset pencarian &amp; filter
          </Button>
        </EmptyState>
      )}
    </section>
  )
}
