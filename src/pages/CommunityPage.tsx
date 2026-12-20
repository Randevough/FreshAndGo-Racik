import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Link, useSearchParams } from 'react-router-dom'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown'
import { MagnifyingGlassIcon as Search } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { PlusIcon as Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { SlidersHorizontalIcon as Sliders } from '@phosphor-icons/react/dist/csr/SlidersHorizontal'
import { XIcon as X } from '@phosphor-icons/react/dist/csr/X'
import { SILK_EASE, SPRING_SILK_PILL } from '../lib/motion'
import { useAuth } from '../store/auth'
import { useCart } from '../store/cart'
import { useStoreData } from '../store/storeData'
import { Button, EmptyState } from '../components/ui'
import BlendCard from '../components/community/BlendCard'
import QuickBuyModal from '../components/community/QuickBuyModal'
import type {
  BottleSizeMl,
  CommunityBlend,
  ConcentrationCode,
  Occasion,
  ScentFamily,
} from '../types'
import '../components/community/community.css'
import '../components/scent-lab/scent-lab.css'

type CommunityTab = 'all' | 'trending' | 'top' | 'newest' | 'remix' | 'mine'

const TABS: { key: CommunityTab; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'trending', label: 'Trending' },
  { key: 'top', label: 'Terfavorit' },
  { key: 'newest', label: 'Terbaru' },
  { key: 'remix', label: 'Hasil Remix' },
  { key: 'mine', label: 'Racikanku' },
]

const OCCASIONS: ('Semua' | Occasion)[] = [
  'Semua',
  'Daily',
  'Office',
  'Date Night',
  'Sport / Outdoor',
  'Formal',
]

const FAMILIES: ('Semua' | ScentFamily)[] = [
  'Semua',
  'Citrus',
  'Fresh',
  'Floral',
  'Woody',
  'Gourmand',
  'Oriental / Spicy',
]

export default function CommunityPage() {
  const { visibleBlends, notes, toggleLikeBlend } = useStoreData()
  const { currentUser, openAuthModal } = useAuth()
  const { addCartItem } = useCart()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialTab = (searchParams.get('tab') as CommunityTab | null) ?? 'all'
  const validInitialTab = TABS.some((t) => t.key === initialTab) ? initialTab : 'all'

  const [activeTab, setActiveTab] = useState<CommunityTab>(validInitialTab)
  const [search, setSearch] = useState('')
  const [occasion, setOccasion] = useState<'Semua' | Occasion>('Semua')
  const [family, setFamily] = useState<'Semua' | ScentFamily>('Semua')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [quickBuyBlend, setQuickBuyBlend] = useState<CommunityBlend | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [pendingLikeId, setPendingLikeId] = useState<string | null>(null)

  useEffect(() => {
    const param = searchParams.get('tab') as CommunityTab | null
    if (param && TABS.some((t) => t.key === param) && param !== activeTab) {
      setActiveTab(param)
    }
  }, [searchParams, activeTab])

  useEffect(() => {
    if (!currentUser || !pendingLikeId) return
    const targetId = pendingLikeId
    setPendingLikeId(null)
    toggleLikeBlend(targetId, currentUser.id)
  }, [currentUser, pendingLikeId, toggleLikeBlend])

  const noteNameMap = useMemo(
    () => new Map(notes.map((n) => [n.id, n.name.toLowerCase()])),
    [notes],
  )

  const filteredBlends = useMemo(() => {
    const q = search.trim().toLowerCase()

    let list = visibleBlends.filter((blend) => {
      if (activeTab === 'remix' && !blend.isRemix) return false
      if (activeTab === 'mine') {
        if (!currentUser || blend.creatorId !== currentUser.id) return false
      }
      if (occasion !== 'Semua' && blend.occasion !== occasion) return false
      if (family !== 'Semua' && blend.dominantFamily !== family) return false

      if (q) {
        const topName = noteNameMap.get(blend.composition.top.noteId) ?? ''
        const midName = noteNameMap.get(blend.composition.middle.noteId) ?? ''
        const baseName = noteNameMap.get(blend.composition.base.noteId) ?? ''
        const haystack = `${blend.name} ${blend.creatorHandle} ${topName} ${midName} ${baseName}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    if (activeTab === 'trending') {
      list = [...list].sort(
        (a, b) => b.purchaseCount * 2 + b.likes - (a.purchaseCount * 2 + a.likes),
      )
    } else if (activeTab === 'top') {
      list = [...list].sort((a, b) => b.likes - a.likes)
    } else if (activeTab === 'newest') {
      list = [...list].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    }

    if (activeTab === 'all') {
      list = [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
    }

    return list
  }, [visibleBlends, activeTab, currentUser, occasion, family, search, noteNameMap])

  const handleTabChange = (tab: CommunityTab) => {
    setActiveTab(tab)
    const next = new URLSearchParams(searchParams)
    if (tab === 'all') next.delete('tab')
    else next.set('tab', tab)
    setSearchParams(next, { replace: true })
  }

  const handleToggleLike = (blendId: string) => {
    if (!currentUser) {
      setPendingLikeId(blendId)
      openAuthModal('Masuk terlebih dahulu untuk menyukai racikan komunitas.')
      return
    }
    toggleLikeBlend(blendId, currentUser.id)
  }

  const handleConfirmQuickBuy = ({
    blend,
    sizeMl,
    concentration,
    unitPrice,
  }: {
    blend: CommunityBlend
    sizeMl: BottleSizeMl
    concentration: ConcentrationCode
    unitPrice: number
  }) => {
    const topNote = notes.find((n) => n.id === blend.composition.top.noteId)
    const midNote = notes.find((n) => n.id === blend.composition.middle.noteId)
    const baseNote = notes.find((n) => n.id === blend.composition.base.noteId)

    addCartItem({
      type: 'community',
      name: blend.name,
      sizeMl,
      concentration,
      unitPrice,
      quantity: 1,
      blendId: blend.id,
      creatorId: blend.creatorId,
      creatorHandle: blend.creatorHandle,
      colors: [topNote?.colorHex ?? 'var(--color-gold)', baseNote?.colorHex ?? 'var(--color-muted)'],
      composition: {
        top: {
          noteId: blend.composition.top.noteId,
          name: topNote?.name ?? blend.composition.top.noteId,
          pct: blend.composition.top.pct,
        },
        middle: {
          noteId: blend.composition.middle.noteId,
          name: midNote?.name ?? blend.composition.middle.noteId,
          pct: blend.composition.middle.pct,
        },
        base: {
          noteId: blend.composition.base.noteId,
          name: baseNote?.name ?? blend.composition.base.noteId,
          pct: blend.composition.base.pct,
        },
      },
    })
    setQuickBuyBlend(null)
    setToast(`"${blend.name}" (${sizeMl} ml ${concentration}) ditambahkan ke Unified Cart.`)
  }

  const activeFilterCount = (occasion !== 'Semua' ? 1 : 0) + (family !== 'Semua' ? 1 : 0)
  const hasAnyFilter = Boolean(search.trim()) || activeFilterCount > 0 || activeTab !== 'all'

  const resetFilters = () => {
    setSearch('')
    setOccasion('Semua')
    setFamily('Semua')
    handleTabChange('all')
  }

  return (
    <section className="wrap page-section community-page">
      <div className="community-head">
        <div>
          <h1>Community Vault</h1>
          <p>
            Jelajahi racikan pilihan komunitas, beli langsung dalam 1 klik, atau Remix formula
            favoritmu di Scent Lab.
          </p>
        </div>
        <Link to="/scent-lab" className="btn btn-primary">
          <Plus size={16} aria-hidden="true" /> Racik &amp; Publish Sendiri
        </Link>
      </div>

      <AnimatePresence>
        {toast && (
          <m.div
            className="scent-lab-toast is-success"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: SILK_EASE }}
          >
            <span>{toast}</span>
            <div className="flex items-center gap-3">
              <Link to="/cart" className="text-link">
                Buka Cart
              </Link>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 32, padding: '4px 8px' }}
                onClick={() => setToast(null)}
              >
                Tutup
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {/* 6 Required Filter Tabs with layoutId sliding pill + 375px scroll-snap */}
      <div className="community-tabs fng-pill-rail" role="tablist" aria-label="Filter tab Community Vault">
        {TABS.map((tab) => {
          const isSelected = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className="community-tab"
              onClick={() => handleTabChange(tab.key)}
            >
              {isSelected && (
                <m.span
                  layoutId="fng-community-tab"
                  className="community-tab-bg"
                  transition={SPRING_SILK_PILL}
                />
              )}
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      <div className="community-toolbar-wrap">
        <div className="community-toolbar">
          <div className="community-search-box">
            <Search size={16} aria-hidden="true" className="community-search-icon" />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 38 }}
              aria-label="Cari racikan komunitas"
              placeholder="Cari nama racikan, @kreator, atau note (Bergamot, Espresso)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn btn-secondary community-filter-toggle"
            aria-expanded={filtersOpen}
            aria-controls="community-filter-drawer"
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <Sliders size={16} aria-hidden="true" />
            <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            <CaretDown
              size={14}
              aria-hidden="true"
              className={`community-filter-caret ${filtersOpen ? 'is-open' : ''}`}
            />
          </button>
        </div>

        <AnimatePresence initial={false}>
          {filtersOpen && (
            <m.div
              id="community-filter-drawer"
              className="community-filter-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: SILK_EASE }}
            >
              <div className="community-filters">
                <div className="community-filter-row" role="group" aria-label="Filter Occasion">
                  <span className="community-filter-label">Occasion</span>
                  {OCCASIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="filter-chip"
                      aria-pressed={occasion === item}
                      onClick={() => setOccasion(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <div className="community-filter-row" role="group" aria-label="Filter Scent Family">
                  <span className="community-filter-label">Family</span>
                  {FAMILIES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="filter-chip"
                      aria-pressed={family === item}
                      onClick={() => setFamily(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </m.div>
          )}
        </AnimatePresence>

        {(activeFilterCount > 0 || search.trim()) && (
          <div className="community-active-chips" aria-label="Filter aktif">
            {search.trim() && (
              <button
                type="button"
                className="community-active-chip"
                onClick={() => setSearch('')}
              >
                <span>Cari: &ldquo;{search.trim()}&rdquo;</span>
                <X size={12} aria-hidden="true" />
              </button>
            )}
            {occasion !== 'Semua' && (
              <button
                type="button"
                className="community-active-chip"
                onClick={() => setOccasion('Semua')}
              >
                <span>Occasion: {occasion}</span>
                <X size={12} aria-hidden="true" />
              </button>
            )}
            {family !== 'Semua' && (
              <button
                type="button"
                className="community-active-chip"
                onClick={() => setFamily('Semua')}
              >
                <span>Family: {family}</span>
                <X size={12} aria-hidden="true" />
              </button>
            )}
            <button type="button" className="text-link text-xs" onClick={resetFilters}>
              Reset
            </button>
          </div>
        )}
      </div>

      <div className="community-meta-bar">
        <span className="tabular-nums">Menampilkan {filteredBlends.length} racikan</span>
        {hasAnyFilter && activeFilterCount === 0 && !search.trim() && (
          <button type="button" className="text-link" onClick={resetFilters}>
            Reset Tab
          </button>
        )}
      </div>

      {activeTab === 'mine' && !currentUser ? (
        <EmptyState title="Login untuk lihat racikanmu">
          <p className="mb-6 text-muted">
            Masuk dengan akun demo (misalnya Nadia Putri) atau akunmu sendiri untuk melihat
            racikan yang sudah kamu publikasikan.
          </p>
          <Button
            type="button"
            onClick={() => openAuthModal('Masuk untuk melihat daftar Racikanku.')}
          >
            Login / Switch Demo Account
          </Button>
        </EmptyState>
      ) : filteredBlends.length === 0 ? (
        <EmptyState title="Belum ada racikan yang cocok">
          <p className="mb-6 text-muted">
            Coba ubah filter atau mulai meracik formula baru di Scent Lab.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button type="button" variant="secondary" onClick={resetFilters}>
              Reset Filter
            </Button>
            <Link to="/scent-lab" className="btn btn-primary">
              Buka Scent Lab
            </Link>
          </div>
        </EmptyState>
      ) : (
        <div className="community-grid">
          {filteredBlends.map((blend, idx) => (
            <BlendCard
              key={blend.id}
              blend={blend}
              notes={notes}
              index={idx}
              liked={Boolean(currentUser && blend.likedBy.includes(currentUser.id))}
              onToggleLike={handleToggleLike}
              onQuickBuy={(b) => setQuickBuyBlend(b)}
            />
          ))}
        </div>
      )}

      <QuickBuyModal
        blend={quickBuyBlend}
        notes={notes}
        onClose={() => setQuickBuyBlend(null)}
        onConfirm={handleConfirmQuickBuy}
      />
    </section>
  )
}