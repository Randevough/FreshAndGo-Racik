import { useMemo, useState, type CSSProperties } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowRightIcon as ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { MagnifyingGlassIcon as Search } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { useStoreData } from '../store/storeData'
import { SCENT_FAMILIES } from '../data/products'
import { SILK_EASE, SPRING_SILK_PILL } from '../lib/motion'
import { formatRupiah, getValidPairings } from '../lib/scentPricing'
import { Button, EmptyState } from '../components/ui'
import ModalShell from '../components/ModalShell'
import type { NoteLayer, ScentFamily } from '../types'
import '../components/scentpedia/scentpedia.css'

const LAYER_TABS: Array<{ key: 'all' | NoteLayer; label: string }> = [
  { key: 'all', label: 'Semua Layer' },
  { key: 'top', label: 'Top Notes' },
  { key: 'middle', label: 'Heart Notes' },
  { key: 'base', label: 'Base Notes' },
]

const LAYER_LABELS: Record<NoteLayer, string> = {
  top: 'Top Note',
  middle: 'Heart Note',
  base: 'Base Note',
}

const LAYER_CONTEXT: Record<'all' | NoteLayer, string> = {
  all: 'Top 5-15m (Opening) / Heart 2-4h (Karakter) / Base 6-12h+ (Dry-Down)',
  top: 'Top 5-15m: Aroma pembuka yang langsung tercium saat semprotan pertama, biasanya segar dan ringan.',
  middle: 'Heart 2-4h: Inti identitas parfum yang muncul setelah opening mereda dan menentukan kepribadian wangi.',
  base: 'Base 6-12h+: Fondasi hangat tahan lama yang bertahan paling lama di kulit dan mengikat keseluruhan aroma.',
}

export default function ScentpediaPage() {
  const { notes: allNotes, products } = useStoreData()
  const notes = useMemo(() => allNotes.filter((n) => !n.archived), [allNotes])
  const [layer, setLayer] = useState<'all' | NoteLayer>('all')
  const [family, setFamily] = useState<'all' | ScentFamily>('all')
  const [query, setQuery] = useState('')
  const [peekNoteId, setPeekNoteId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('id')
    return notes.filter((note) => {
      if (layer !== 'all' && note.layer !== layer) return false
      if (family !== 'all' && note.family !== family) return false
      if (!q) return true
      const hay = `${note.name} ${note.shortVibe} ${note.description} ${note.origin ?? ''} ${note.smellsLike ?? ''} ${(note.scentProfile ?? []).join(' ')} ${note.family} ${note.occasions.join(' ')}`
      return hay.toLocaleLowerCase('id').includes(q)
    })
  }, [notes, layer, family, query])

  const peekNote = useMemo(
    () => (peekNoteId ? notes.find((n) => n.id === peekNoteId) ?? null : null),
    [notes, peekNoteId],
  )
  const peekPairings = useMemo(
    () => (peekNote ? getValidPairings(notes, peekNote) : []),
    [notes, peekNote],
  )
  const relatedSignatures = useMemo(() => {
    if (!peekNote) return []
    const tokens = peekNote.name
      .toLocaleLowerCase('id')
      .split(/\s+/)
      .filter((t) => t.length > 3 && !['clean', 'white', 'soft', 'crisp', 'roasted', 'smoky', 'royal', 'golden'].includes(t))
    const direct = products.filter((p) => {
      if (!p.published) return false
      const hay = `${p.notes.top} ${p.notes.middle} ${p.notes.base} ${p.desc}`.toLocaleLowerCase('id')
      return tokens.some((tok) => hay.includes(tok))
    })
    if (direct.length > 0) return direct.slice(0, 3)
    return products.filter((p) => p.published && p.family === peekNote.family).slice(0, 2)
  }, [peekNote, products])

  return (
    <section className="wrap page-section">
      <div className="scentpedia-head">
        <h1>Scentpedia</h1>
        <p>
          Panduan interaktif {notes.length} bibit parfum Fresh &amp; Go. Kenali asal, karakter,
          analogi aroma, dan langsung racik di Scent Lab.
        </p>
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

        <p className="scentpedia-context-bar" aria-live="polite">
          {LAYER_CONTEXT[layer]}
        </p>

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
          {filtered.map((note) => (
            <m.article
              layout="position"
              initial={false}
              transition={{
                duration: 0.2,
                ease: SILK_EASE,
              }}
              key={note.id}
              id={`note-card-${note.id}`}
              className="scentpedia-card"
            >
              <button
                type="button"
                className="scentpedia-card-trigger"
                onClick={() => setPeekNoteId(note.id)}
                aria-label={`Buka detail dan pairing untuk ${note.name}`}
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
                    <div className="min-w-0">
                      <p className="editorial-eyebrow">
                        {LAYER_LABELS[note.layer]} / {note.family}
                      </p>
                      <h2 className="mt-1">{note.name}</h2>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <strong className="text-xs font-bold tabular-nums">
                      {formatRupiah(note.pricePerMl)}/ml
                    </strong>
                    {!note.inStock ? (
                      <span className="fng-tag-danger">Stok Habis</span>
                    ) : note.tier === 'reserve' ? (
                      <span className="fng-tag-outline">Reserve</span>
                    ) : null}
                  </div>
                </div>

                <p className="scentpedia-vibe">{note.shortVibe}</p>

                <div
                  className="scentpedia-intensity"
                  aria-label={`Intensitas ${note.intensity} dari 5`}
                >
                  <span className="editorial-eyebrow">Intensitas</span>
                  <span className="scentpedia-intensity-track" aria-hidden="true">
                    <span
                      className="scentpedia-intensity-fill"
                      style={{ width: `${(note.intensity / 5) * 100}%` }}
                    />
                  </span>
                  <span className="text-xs text-muted tabular-nums">{note.intensity}/5</span>
                </div>
              </button>

              <div className="scentpedia-card-foot">
                <button
                  type="button"
                  className="btn btn-secondary scentpedia-detail-btn"
                  onClick={() => setPeekNoteId(note.id)}
                >
                  Detail &amp; Pairing
                </button>
                {note.inStock ? (
                  <Link
                    to={`/scent-lab?addNote=${note.id}`}
                    className="btn btn-secondary scentpedia-racik-btn"
                  >
                    Racik <ArrowRight className="arrow-motion arrow-right" size={15} aria-hidden="true" />
                  </Link>
                ) : (
                  <Button variant="secondary" disabled>
                    Habis
                  </Button>
                )}
              </div>
            </m.article>
          ))}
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

      <ModalShell
        open={Boolean(peekNote)}
        onClose={() => setPeekNoteId(null)}
        titleId="scentpedia-peek-title"
        title={peekNote?.name ?? ''}
        subtitle={
          peekNote
            ? `${LAYER_LABELS[peekNote.layer]} / ${peekNote.family} / ${formatRupiah(peekNote.pricePerMl)}/ml`
            : undefined
        }
        size="wide"
        bodyKey={peekNote?.id}
        closeLabel="Tutup detail bibit aroma"
        headerLeading={
          peekNote ? (
            <m.span
              key={peekNote.id}
              className="scentpedia-swatch scentpedia-swatch-lg"
              style={
                {
                  backgroundColor: peekNote.colorHex,
                  '--swatch-color': peekNote.colorHex,
                } as CSSProperties
              }
              initial={{ scale: 0.82, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.24, ease: SILK_EASE }}
              aria-hidden="true"
            />
          ) : undefined
        }
        headerBadge={
          peekNote ? (
            !peekNote.inStock ? (
              <span className="fng-tag-danger">Stok Lab Habis</span>
            ) : peekNote.tier === 'reserve' ? (
              <span className="fng-tag-outline">Reserve</span>
            ) : undefined
          ) : undefined
        }
        footer={
          peekNote ? (
            <div className="scentpedia-modal-foot">
              <div className="scentpedia-modal-foot-meta">
                <span className="scentpedia-modal-foot-price tabular-nums">
                  {formatRupiah(peekNote.pricePerMl)}
                  <span>/ml</span>
                </span>
                <span className="scentpedia-modal-foot-layer">
                  {LAYER_LABELS[peekNote.layer]} / {peekNote.family}
                </span>
              </div>
              <div className="scentpedia-modal-foot-actions">
                <Button variant="secondary" type="button" onClick={() => setPeekNoteId(null)}>
                  Tutup
                </Button>
                {peekNote.inStock ? (
                  <Link
                    to={`/scent-lab?addNote=${peekNote.id}`}
                    className="btn btn-primary"
                    onClick={() => setPeekNoteId(null)}
                  >
                    Racik dengan Note Ini{' '}
                    <ArrowRight className="arrow-motion arrow-right" size={16} aria-hidden="true" />
                  </Link>
                ) : (
                  <Button disabled>Stok Lab Habis</Button>
                )}
              </div>
            </div>
          ) : undefined
        }
      >
        <AnimatePresence mode="wait" initial={false}>
          {peekNote && (
            <m.div
              key={peekNote.id}
              className="scentpedia-sheet"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: SILK_EASE }}
            >
              <div className="scentpedia-sheet-grid">
                {/* Left Column: Olfactive Story & Impression */}
                <div className="scentpedia-sheet-primary">
                  <div className="scentpedia-sheet-hero">
                    <p className="scentpedia-sheet-vibe">{peekNote.shortVibe}</p>
                    <p className="editorial-eyebrow">{peekNote.occasions.join(' / ')}</p>
                  </div>

                  <p className="scentpedia-sheet-desc">{peekNote.description}</p>

                  {peekNote.smellsLike && (
                    <div className="scentpedia-analogy-box">
                      <span className="editorial-eyebrow">Tercium Seperti</span>
                      <p>{peekNote.smellsLike}</p>
                    </div>
                  )}

                  {peekNote.scentProfile && peekNote.scentProfile.length > 0 && (
                    <div className="scentpedia-sheet-section">
                      <span className="editorial-eyebrow">Karakter Utama</span>
                      <div className="scentpedia-profile-row" aria-label="Karakter utama aroma">
                        {peekNote.scentProfile.map((trait) => (
                          <span key={trait} className="scentpedia-profile-pill">
                            {trait}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Lab Telemetry & Pairings */}
                <div className="scentpedia-sheet-aside">
                  <div
                    className="scentpedia-intensity-card"
                    aria-label={`Intensitas ${peekNote.intensity} dari 5`}
                  >
                    <div className="scentpedia-intensity-head">
                      <span className="editorial-eyebrow">Intensitas Aroma</span>
                      <span className="scentpedia-intensity-value tabular-nums">
                        {peekNote.intensity}
                        <span>/5</span>
                      </span>
                    </div>
                    <div className="scentpedia-intensity-meter" aria-hidden="true">
                      <span className="scentpedia-intensity-track">
                        <m.span
                          key={`bar-${peekNote.id}`}
                          className="scentpedia-intensity-fill"
                          style={{ transformOrigin: 'left' }}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: peekNote.intensity / 5 }}
                          transition={{ duration: 0.42, ease: SILK_EASE }}
                        />
                      </span>
                      <div className="scentpedia-intensity-ticks">
                        {[1, 2, 3, 4, 5].map((step) => (
                          <span
                            key={step}
                            className={`scentpedia-intensity-tick${step <= peekNote.intensity ? ' is-filled' : ''}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {(peekNote.origin || peekNote.recommendedPct || peekNote.longevityHint) && (
                    <dl className="scentpedia-facts-grid">
                      {peekNote.recommendedPct && (
                        <div className="scentpedia-fact-item">
                          <dt className="editorial-eyebrow">Takaran Ideal di Lab</dt>
                          <dd className="scentpedia-fact-strong tabular-nums">
                            {peekNote.recommendedPct}
                          </dd>
                        </div>
                      )}
                      {peekNote.origin && (
                        <div className="scentpedia-fact-item">
                          <dt className="editorial-eyebrow">Asal &amp; Ekstraksi</dt>
                          <dd>{peekNote.origin}</dd>
                        </div>
                      )}
                      {peekNote.longevityHint && (
                        <div className="scentpedia-fact-item">
                          <dt className="editorial-eyebrow">Peran &amp; Daya Tahan</dt>
                          <dd>{peekNote.longevityHint}</dd>
                        </div>
                      )}
                    </dl>
                  )}

                  {relatedSignatures.length > 0 && (
                    <div className="scentpedia-sheet-section">
                      <span className="editorial-eyebrow">Terkait di Signature Collection</span>
                      <div className="scentpedia-pairings">
                        {relatedSignatures.map((prod) => (
                          <Link
                            key={prod.id}
                            to={`/produk/${prod.slug}`}
                            className="scentpedia-pairing-btn"
                            onClick={() => setPeekNoteId(null)}
                          >
                            <span
                              className="note-dot"
                              style={{ backgroundColor: prod.colors[0] }}
                              aria-hidden="true"
                            />
                            <span>{prod.name}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {peekPairings.length > 0 && (
                    <div className="scentpedia-sheet-section">
                      <span className="editorial-eyebrow">Best Pairings (klik untuk lihat)</span>
                      <div className="scentpedia-pairings">
                        {peekPairings.map((pair) => (
                          <button
                            key={pair.id}
                            type="button"
                            className="scentpedia-pairing-btn"
                            onClick={() => setPeekNoteId(pair.id)}
                          >
                            <span
                              className="note-dot"
                              style={{ backgroundColor: pair.colorHex }}
                              aria-hidden="true"
                            />
                            <span>{pair.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </ModalShell>
    </section>
  )
}
