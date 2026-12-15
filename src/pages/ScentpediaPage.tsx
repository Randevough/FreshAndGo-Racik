import { useMemo, useState, type CSSProperties } from 'react'
import { m } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowRightIcon as ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { MagnifyingGlassIcon as Search } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { useStoreData } from '../store/storeData'
import { SCENT_FAMILIES } from '../data/products'
import { SILK_EASE, SPRING_SILK_PILL } from '../lib/motion'
import { formatRupiah, getValidPairings } from '../lib/scentPricing'
import { Button, EmptyState } from '../components/ui'
import type { NoteLayer, ScentFamily } from '../types'
import '../components/scentpedia/scentpedia.css'

const LAYER_TABS: Array<{ key: 'all' | NoteLayer; label: string }> = [
  { key: 'all', label: 'Semua Layer' },
  { key: 'top', label: 'Top Notes' },
  { key: 'middle', label: 'Middle Notes' },
  { key: 'base', label: 'Base Notes' },
]

const LAYER_LABELS: Record<NoteLayer, string> = {
  top: 'Top Note',
  middle: 'Heart Note',
  base: 'Base Note',
}

const TIER_LABELS: Record<string, string> = {
  essential: 'Essential',
  artisan: 'Artisan',
  reserve: 'Reserve',
}

export default function ScentpediaPage() {
  const { notes } = useStoreData()
  const [layer, setLayer] = useState<'all' | NoteLayer>('all')
  const [family, setFamily] = useState<'all' | ScentFamily>('all')
  const [query, setQuery] = useState('')
  const [highlightedId, setHighlightedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('id')
    return notes.filter((note) => {
      if (layer !== 'all' && note.layer !== layer) return false
      if (family !== 'all' && note.family !== family) return false
      if (!q) return true
      const hay = `${note.name} ${note.shortVibe} ${note.description} ${note.family} ${note.occasions.join(' ')}`
      return hay.toLocaleLowerCase('id').includes(q)
    })
  }, [notes, layer, family, query])

  const jumpToNote = (targetId: string) => {
    setLayer('all')
    setFamily('all')
    setQuery('')
    setHighlightedId(targetId)
    requestAnimationFrame(() => {
      document.getElementById(`note-card-${targetId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    })
  }

  return (
    <section className="wrap page-section">
      <div className="scentpedia-head">
        <h1>Scentpedia</h1>
        <p>
          Panduan interaktif 18 bibit parfum Fresh &amp; Go. Kenali lapisan Top, Heart, dan Base
          Notes lalu langsung coba racik di Scent Lab.
        </p>
      </div>

      <div className="scentpedia-explainer" aria-label="Penjelasan piramida aroma">
        <article className="scentpedia-layer-box">
          <div className="flex items-center justify-between gap-2">
            <span>Top Notes / 5–15 menit pertama</span>
            <span className="scentpedia-layer-index">01</span>
          </div>
          <strong>Kesan Pertama (Opening)</strong>
          <p>Aroma pembuka yang langsung tercium saat semprotan pertama — biasanya segar dan ringan.</p>
        </article>
        <article className="scentpedia-layer-box">
          <div className="flex items-center justify-between gap-2">
            <span>Heart Notes / 2–4 jam</span>
            <span className="scentpedia-layer-index">02</span>
          </div>
          <strong>Karakter Utama (Heart)</strong>
          <p>Inti identitas parfum yang muncul setelah opening mereda dan menentukan kepribadian wangi.</p>
        </article>
        <article className="scentpedia-layer-box">
          <div className="flex items-center justify-between gap-2">
            <span>Base Notes / 6–12+ jam</span>
            <span className="scentpedia-layer-index">03</span>
          </div>
          <strong>Penutup Tahan Lama (Dry-Down)</strong>
          <p>Fondasi hangat yang bertahan paling lama di kulit dan mengikat keseluruhan aroma.</p>
        </article>
      </div>

      <div className="scentpedia-controls">
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="scentpedia-tabs fng-pill-rail" role="group" aria-label="Filter layer aroma">
            {LAYER_TABS.map((item) => {
              const active = layer === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  className="scentpedia-tab"
                  aria-pressed={active}
                  onClick={() => setLayer(item.key)}
                >
                  {active && (
                    <m.span
                      layoutId="fng-scentpedia-tab"
                      className="scentpedia-tab-bg"
                      transition={SPRING_SILK_PILL}
                    />
                  )}
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>

          <div className="relative flex-1 md:max-w-xs">
            <Search
              size={16}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 36 }}
              aria-label="Cari bibit aroma"
              placeholder="Cari note atau vibe (kopi, segar, manis)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="scentpedia-chips" role="group" aria-label="Filter scent family">
          <button
            type="button"
            className="scentpedia-chip"
            aria-pressed={family === 'all'}
            onClick={() => setFamily('all')}
          >
            Semua Family
          </button>
          {SCENT_FAMILIES.map((fam) => (
            <button
              key={fam}
              type="button"
              className="scentpedia-chip"
              aria-pressed={family === fam}
              onClick={() => setFamily(fam)}
            >
              {fam}
            </button>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted mb-5 tabular-nums" aria-live="polite">
        Menampilkan {filtered.length} dari {notes.length} bibit aroma
      </p>

      {filtered.length ? (
        <div className="scentpedia-grid">
          {filtered.map((note, idx) => {
            const pairings = getValidPairings(notes, note)
            return (
              <m.article
                layout="position"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(idx, 5) * 0.035,
                  ease: SILK_EASE,
                }}
                key={note.id}
                id={`note-card-${note.id}`}
                className={`scentpedia-card ${highlightedId === note.id ? 'is-highlighted' : ''}`}
              >
                <div className="scentpedia-card-top">
                  <div className="scentpedia-title-wrap">
                    <span
                      className="scentpedia-swatch"
                      style={
                        {
                          backgroundColor: note.colorHex,
                          '--swatch-color': note.colorHex,
                        } as CSSProperties
                      }
                      aria-hidden="true"
                    />
                    <div>
                      <h2>{note.name}</h2>
                      <p className="text-xs text-muted mt-0.5">{note.family}</p>
                    </div>
                  </div>
                </div>

                <div className="scentpedia-badges">
                  <span className="scentpedia-badge">{LAYER_LABELS[note.layer]}</span>
                  <span className="scentpedia-badge">
                    {TIER_LABELS[note.tier]} / {formatRupiah(note.pricePerMl)}/ml
                  </span>
                  {!note.inStock && <span className="scentpedia-badge is-out">Stok Lab Habis</span>}
                </div>

                <p className="text-sm font-medium">{note.shortVibe}</p>
                <p className="text-sm text-muted">{note.description}</p>

                <div className="scentpedia-intensity" aria-label={`Intensitas ${note.intensity} dari 5`}>
                  <span>Intensitas</span>
                  <span className="scentpedia-dots" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((dot) => (
                      <span
                        key={dot}
                        className={`scentpedia-dot ${dot <= note.intensity ? 'is-filled' : ''}`}
                      />
                    ))}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {note.occasions.map((occ) => (
                    <span
                      key={occ}
                      className="text-xs px-2 py-0.5 rounded-[6px] border border-line bg-surface-muted text-muted"
                    >
                      {occ}
                    </span>
                  ))}
                </div>

                {pairings.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted mb-1.5">Best Pairings:</p>
                    <div className="scentpedia-pairings">
                      {pairings.map((pair) => (
                        <button
                          key={pair.id}
                          type="button"
                          className="scentpedia-pairing-btn"
                          onClick={() => jumpToNote(pair.id)}
                        >
                          {pair.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="scentpedia-card-foot">
                  {note.inStock ? (
                    <Link
                      to={`/scent-lab?addNote=${note.id}`}
                      className="btn btn-primary w-full"
                    >
                      Racik dengan Note Ini <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  ) : (
                    <Button disabled className="w-full">
                      Stok Lab Habis
                    </Button>
                  )}
                </div>
              </m.article>
            )
          })}
        </div>
      ) : (
        <EmptyState title="Note tidak ditemukan">
          <p className="mb-6">Coba kata kunci lain atau reset filter layer &amp; family.</p>
          <Button
            onClick={() => {
              setLayer('all')
              setFamily('all')
              setQuery('')
            }}
          >
            Reset Filter
          </Button>
        </EmptyState>
      )}
    </section>
  )
}