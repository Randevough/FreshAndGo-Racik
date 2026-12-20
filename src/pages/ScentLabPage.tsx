import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BookmarkSimpleIcon as Bookmark } from '@phosphor-icons/react/dist/csr/BookmarkSimple'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown'
import { CheckIcon as Check } from '@phosphor-icons/react/dist/csr/Check'
import { MagnifyingGlassIcon as Search } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { ShuffleIcon as Shuffle } from '@phosphor-icons/react/dist/csr/Shuffle'
import { ShoppingBagIcon as ShoppingBag } from '@phosphor-icons/react/dist/csr/ShoppingBag'
import { SparkleIcon as Sparkle } from '@phosphor-icons/react/dist/csr/Sparkle'
import { XIcon as X } from '@phosphor-icons/react/dist/csr/X'
import { PRICING_CONFIG } from '../data/seed'
import { SILK_EASE, SPRING_SILK_PILL } from '../lib/motion'
import {
  calculateCustomPrice,
  formatConcentrationTag,
  formatLayerLabel,
  formatRupiah,
  normalizePyramid,
} from '../lib/scentPricing'
import { useAuth } from '../store/auth'
import { useCart } from '../store/cart'
import { useStoreData } from '../store/storeData'
import { Button, Field } from '../components/ui'
import RollingPrice from '../components/RollingPrice'
import BottlePreview from '../components/scent-lab/BottlePreview'
import PyramidVisualizer from '../components/scent-lab/PyramidVisualizer'
import PublishBlendModal from '../components/scent-lab/PublishBlendModal'
import type {
  BlendComposition,
  BottleSizeMl,
  CommunityBlend,
  ConcentrationCode,
  NoteLayer,
  Occasion,
  PerfumeNote,
  ScentFamily,
} from '../types'
import '../components/scent-lab/scent-lab.css'

const LAYER_META: { key: NoteLayer; label: string; shortLabel: string }[] = [
  { key: 'top', label: 'Top', shortLabel: 'TOP' },
  { key: 'middle', label: 'Heart', shortLabel: 'HEART' },
  { key: 'base', label: 'Base', shortLabel: 'BASE' },
]

function pickStarterNoteId(notes: PerfumeNote[], layer: NoteLayer, preferredId: string): string {
  const preferred = notes.find((n) => n.id === preferredId && n.layer === layer && n.inStock)
  if (preferred) return preferred.id
  const firstInStock = notes.find((n) => n.layer === layer && n.inStock)
  if (firstInStock) return firstInStock.id
  const anyLayer = notes.find((n) => n.layer === layer)
  return anyLayer?.id ?? preferredId
}

function resolveDominantFamily(
  composition: BlendComposition,
  topNote: PerfumeNote,
  midNote: PerfumeNote,
  baseNote: PerfumeNote,
): ScentFamily {
  const ranked: { pct: number; family: ScentFamily }[] = [
    { pct: composition.middle.pct, family: midNote.family },
    { pct: composition.base.pct, family: baseNote.family },
    { pct: composition.top.pct, family: topNote.family },
  ]
  ranked.sort((a, b) => b.pct - a.pct)
  return ranked[0].family
}

const LAB_PRESETS: Record<
  string,
  {
    name: string
    subtitle: string
    sizeMl: BottleSizeMl
    concentration: ConcentrationCode
    composition: BlendComposition
  }
> = {
  'fresh-office': {
    name: 'Fresh Office 9-to-5',
    subtitle: 'Crisp Citrus & Tea',
    sizeMl: 50,
    concentration: 'EDP',
    composition: {
      top: { noteId: 'note-bergamot', pct: 30 },
      middle: { noteId: 'note-green-tea', pct: 40 },
      base: { noteId: 'note-cedarwood', pct: 30 },
    },
  },
  'coffee-date': {
    name: 'Warm Coffee Date',
    subtitle: 'Spiced Espresso & Vanilla',
    sizeMl: 50,
    concentration: 'Extrait',
    composition: {
      top: { noteId: 'note-cardamom', pct: 25 },
      middle: { noteId: 'note-espresso', pct: 40 },
      base: { noteId: 'note-vanilla', pct: 35 },
    },
  },
  'clean-rain': {
    name: 'Clean Rain Morning',
    subtitle: 'Airy Citrus & Vetiver',
    sizeMl: 50,
    concentration: 'EDP',
    composition: {
      top: { noteId: 'note-yuzu', pct: 30 },
      middle: { noteId: 'note-iris', pct: 40 },
      base: { noteId: 'note-vetiver', pct: 30 },
    },
  },
}

export default function ScentLabPage() {
  const { notes, visibleBlends, bottleSizes, addCommunityBlend } = useStoreData()
  const selectableNotes = useMemo(() => notes.filter((n) => !n.archived), [notes])
  const { currentUser, openAuthModal, saveCustomFormula } = useAuth()
  const { addCartItem } = useCart()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const [activeLayer, setActiveLayer] = useState<NoteLayer>('top')
  const [noteQuery, setNoteQuery] = useState('')
  const [noteFamily, setNoteFamily] = useState<'all' | ScentFamily>('all')
  const [composition, setComposition] = useState<BlendComposition>(() => ({
    top: { noteId: pickStarterNoteId(selectableNotes, 'top', 'note-bergamot'), pct: 30 },
    middle: { noteId: pickStarterNoteId(selectableNotes, 'middle', 'note-green-tea'), pct: 40 },
    base: { noteId: pickStarterNoteId(selectableNotes, 'base', 'note-cedarwood'), pct: 30 },
  }))
  const [sizeMl, setSizeMl] = useState<BottleSizeMl>(50)
  const [concentration, setConcentration] = useState<ConcentrationCode>('EDP')
  const [labelName, setLabelName] = useState('Senja di Kemang')
  const [labelSubtitle, setLabelSubtitle] = useState('')
  const [labelError, setLabelError] = useState<string | undefined>(undefined)
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [publishOpen, setPublishOpen] = useState(false)
  const [remixSourceId, setRemixSourceId] = useState<string | null>(null)
  const [sprayKey, setSprayKey] = useState(0)
  const [justAdded, setJustAdded] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'danger' | 'info'; message: string } | null>(
    null,
  )
  const [pendingAuthAction, setPendingAuthAction] = useState<'save' | 'publish' | null>(null)

  const remixSource: CommunityBlend | null = useMemo(
    () => (remixSourceId ? visibleBlends.find((b) => b.id === remixSourceId) ?? null : null),
    [visibleBlends, remixSourceId],
  )

  const addNoteParam = searchParams.get('addNote')
  const remixParam = searchParams.get('remix')
  const savedParam = searchParams.get('saved')
  const presetParam = searchParams.get('preset')

  useEffect(() => {
    if (addNoteParam) {
      const target = selectableNotes.find((n) => n.id === addNoteParam)
      if (target) {
        if (!target.inStock) {
          setToast({
            type: 'danger',
            message: `${target.name} sedang habis stok di Lab. Pilih bibit lain yang tersedia.`,
          })
        } else {
          setComposition((prev) => ({
            ...prev,
            [target.layer]: { ...prev[target.layer], noteId: target.id },
          }))
          setActiveLayer(target.layer)
          setToast({
            type: 'success',
            message: `Ditambahkan dari Scentpedia: ${target.name} (${formatLayerLabel(target.layer, 'short')}).`,
          })
        }
      }
      return
    }

    if (remixParam) {
      const source = visibleBlends.find((b) => b.id === remixParam)
      if (source) {
        setComposition({
          top: { ...source.composition.top },
          middle: { ...source.composition.middle },
          base: { ...source.composition.base },
        })
        setSizeMl(source.recommendedSize)
        setConcentration(source.recommendedConcentration)
        setLabelName(`${source.name.slice(0, 17)} Remix`.slice(0, 24))
        setRemixSourceId(source.id)
        setToast({
          type: 'info',
          message: `Mode Remix aktif dari "${source.name}" oleh ${source.creatorHandle}.`,
        })
      }
      return
    }

    if (presetParam && LAB_PRESETS[presetParam]) {
      const preset = LAB_PRESETS[presetParam]
      setComposition({
        top: { ...preset.composition.top },
        middle: { ...preset.composition.middle },
        base: { ...preset.composition.base },
      })
      setSizeMl(preset.sizeMl)
      setConcentration(preset.concentration)
      setLabelName(preset.name.slice(0, 24))
      setLabelSubtitle(preset.subtitle.slice(0, 36))
      setRemixSourceId(null)
      setToast({
        type: 'success',
        message: `Preset "${preset.name}" dimuat. Silakan ubah note atau rasio sesuai seleramu.`,
      })
      return
    }

    if (savedParam && currentUser?.savedFormulas?.length) {
      const found = currentUser.savedFormulas.find((f) => f.id === savedParam)
      if (found) {
        setComposition({
          top: { ...found.composition.top },
          middle: { ...found.composition.middle },
          base: { ...found.composition.base },
        })
        setSizeMl(found.sizeMl)
        setConcentration(found.concentration)
        setLabelName(found.name.slice(0, 24))
        setLabelSubtitle((found.labelSubtitle ?? '').slice(0, 36))
        setRemixSourceId(null)
        setToast({
          type: 'success',
          message: `Formula tersimpan "${found.name}" dimuat ke Scent Lab.`,
        })
      }
    }
  }, [addNoteParam, remixParam, savedParam, presetParam, notes, selectableNotes, visibleBlends, currentUser])

  const notesByLayer = useMemo(() => {
    return {
      top: selectableNotes.filter((n) => n.layer === 'top'),
      middle: selectableNotes.filter((n) => n.layer === 'middle'),
      base: selectableNotes.filter((n) => n.layer === 'base'),
    }
  }, [selectableNotes])

  const topNote = notes.find((n) => n.id === composition.top.noteId) ?? notesByLayer.top[0]
  const midNote = notes.find((n) => n.id === composition.middle.noteId) ?? notesByLayer.middle[0]
  const baseNote = notes.find((n) => n.id === composition.base.noteId) ?? notesByLayer.base[0]

  const dominantColor = useMemo(() => {
    if (!topNote || !midNote || !baseNote) return 'var(--color-line-strong)'
    const maxPct = Math.max(composition.top.pct, composition.middle.pct, composition.base.pct)
    if (composition.middle.pct === maxPct) return midNote.colorHex
    if (composition.base.pct === maxPct) return baseNote.colorHex
    return topNote.colorHex
  }, [composition, topNote, midNote, baseNote])

  const outOfStockSelected = useMemo(
    () => [topNote, midNote, baseNote].filter((n) => n && !n.inStock),
    [topNote, midNote, baseNote],
  )
  const hasOutOfStock = outOfStockSelected.length > 0

  const pricing = useMemo(
    () =>
      calculateCustomPrice({
        bottleSizeMl: sizeMl,
        concentration,
        composition,
        notes,
        bottleSizes,
      }),
    [sizeMl, concentration, composition, notes, bottleSizes],
  )

  useEffect(() => {
    if (!currentUser || !pendingAuthAction) return
    const action = pendingAuthAction
    setPendingAuthAction(null)
    if (action === 'save') {
      const cleanName = labelName.trim() || 'Formula Tanpa Nama'
      saveCustomFormula({
        id: `saved-${Date.now()}`,
        name: cleanName.slice(0, 24),
        labelSubtitle: labelSubtitle.trim() || undefined,
        sizeMl,
        concentration,
        composition,
        savedAt: new Date().toISOString(),
      })
      setToast({
        type: 'success',
        message: `Formula "${cleanName}" tersimpan di halaman Akun & Pesanan.`,
      })
    } else if (action === 'publish') {
      setPublishOpen(true)
    }
  }, [
    currentUser,
    pendingAuthAction,
    labelName,
    labelSubtitle,
    sizeMl,
    concentration,
    composition,
    saveCustomFormula,
  ])

  const handleSliderChange = (layer: NoteLayer, rawValue: number) => {
    setComposition((prev) => {
      const normalized = normalizePyramid(
        { top: prev.top.pct, middle: prev.middle.pct, base: prev.base.pct },
        layer,
        rawValue,
      )
      return {
        top: { ...prev.top, pct: normalized.top },
        middle: { ...prev.middle, pct: normalized.middle },
        base: { ...prev.base, pct: normalized.base },
      }
    })
  }

  const handleSelectNote = (layer: NoteLayer, note: PerfumeNote) => {
    if (!note.inStock) return
    setComposition((prev) => ({
      ...prev,
      [layer]: { ...prev[layer], noteId: note.id },
    }))
  }

  const handleRandomize = () => {
    const pickRandom = (layer: NoteLayer): PerfumeNote => {
      const pool = notesByLayer[layer].filter((n) => n.inStock)
      const list = pool.length ? pool : notesByLayer[layer]
      return list[Math.floor(Math.random() * list.length)]
    }
    const randTopPct = 20 + Math.floor(Math.random() * 16)
    const normalized = normalizePyramid({ top: 30, middle: 40, base: 30 }, 'top', randTopPct)
    const nextTop = pickRandom('top')
    const nextMid = pickRandom('middle')
    const nextBase = pickRandom('base')

    setComposition({
      top: { noteId: nextTop.id, pct: normalized.top },
      middle: { noteId: nextMid.id, pct: normalized.middle },
      base: { noteId: nextBase.id, pct: normalized.base },
    })
    setSprayKey((k) => k + 1)
    setToast({
      type: 'info',
      message: `Racikan acak siap: ${nextTop.name} + ${nextMid.name} + ${nextBase.name}.`,
    })
  }

  const validateLabel = (): string | null => {
    const trimmed = labelName.trim()
    if (!trimmed) {
      setLabelError('Masukkan nama parfum untuk dicetak di label botol (maks. 24 karakter).')
      return null
    }
    setLabelError(undefined)
    return trimmed.slice(0, 24)
  }

  const handleAddToCart = () => {
    if (hasOutOfStock) {
      setToast({
        type: 'danger',
        message: 'Ganti bibit yang sedang habis stok terlebih dahulu sebelum masuk keranjang.',
      })
      return
    }
    const cleanName = validateLabel()
    if (!cleanName || !topNote || !midNote || !baseNote) return

    addCartItem({
      type: 'custom',
      name: cleanName,
      sizeMl,
      concentration,
      unitPrice: pricing.finalPrice,
      quantity: 1,
      labelSubtitle: labelSubtitle.trim() || undefined,
      colors: [topNote.colorHex, baseNote.colorHex],
      composition: {
        top: { noteId: topNote.id, name: topNote.name, pct: composition.top.pct },
        middle: { noteId: midNote.id, name: midNote.name, pct: composition.middle.pct },
        base: { noteId: baseNote.id, name: baseNote.name, pct: composition.base.pct },
      },
    })
    setSprayKey((k) => k + 1)
    setJustAdded(true)
    window.setTimeout(() => setJustAdded(false), 1200)
    setToast({
      type: 'success',
      message: `"${cleanName}" (${sizeMl} ml ${concentration}) ditambahkan ke Unified Cart.`,
    })
  }

  const handleSaveFormula = () => {
    const cleanName = validateLabel()
    if (!cleanName) return
    if (!currentUser) {
      setPendingAuthAction('save')
      openAuthModal('Masuk terlebih dahulu untuk menyimpan formula racikanmu.')
      return
    }
    saveCustomFormula({
      id: `saved-${Date.now()}`,
      name: cleanName,
      labelSubtitle: labelSubtitle.trim() || undefined,
      sizeMl,
      concentration,
      composition,
      savedAt: new Date().toISOString(),
    })
    setToast({
      type: 'success',
      message: `Formula "${cleanName}" tersimpan di halaman Akun & Pesanan.`,
    })
  }

  const handleOpenPublish = () => {
    if (hasOutOfStock) {
      setToast({
        type: 'danger',
        message: 'Tidak bisa publish racikan dengan bibit yang sedang habis stok.',
      })
      return
    }
    const cleanName = validateLabel()
    if (!cleanName) return
    if (!currentUser) {
      setPendingAuthAction('publish')
      openAuthModal('Masuk terlebih dahulu untuk mempublikasikan racikan ke Community Vault.')
      return
    }
    setPublishOpen(true)
  }

  const handleConfirmPublish = ({
    description,
    occasion,
  }: {
    description: string
    occasion: Occasion
  }) => {
    if (!currentUser || !topNote || !midNote || !baseNote) return
    const cleanName = labelName.trim().slice(0, 24)
    const newBlend: CommunityBlend = {
      id: `blend-${Date.now()}`,
      name: cleanName,
      creatorId: currentUser.id,
      creatorHandle: currentUser.handle,
      description,
      occasion,
      dominantFamily: resolveDominantFamily(composition, topNote, midNote, baseNote),
      composition: {
        top: { ...composition.top },
        middle: { ...composition.middle },
        base: { ...composition.base },
      },
      recommendedSize: sizeMl,
      recommendedConcentration: concentration,
      likes: 0,
      likedBy: [],
      purchaseCount: 0,
      isRemix: Boolean(remixSource),
      remixedFrom: remixSource
        ? {
            blendId: remixSource.id,
            blendName: remixSource.name,
            creatorHandle: remixSource.creatorHandle,
          }
        : null,
      createdAt: new Date().toISOString(),
    }

    addCommunityBlend(newBlend)
    setPublishOpen(false)
    navigate(remixSource ? '/community?tab=remix' : '/community?tab=newest')
  }

  const clearRemixMode = () => {
    setRemixSourceId(null)
    if (searchParams.has('remix')) {
      const next = new URLSearchParams(searchParams)
      next.delete('remix')
      setSearchParams(next, { replace: true })
    }
  }

  const activeLayerNotes = notesByLayer[activeLayer]
  const activeSelectedNote =
    activeLayer === 'top' ? topNote : activeLayer === 'middle' ? midNote : baseNote
  const activePairingNotes = useMemo(() => {
    if (!activeSelectedNote?.bestPairings?.length) return []
    return activeSelectedNote.bestPairings
      .map((id) => selectableNotes.find((n) => n.id === id))
      .filter((n): n is PerfumeNote => Boolean(n))
      .slice(0, 3)
  }, [activeSelectedNote, selectableNotes])
  const activeLayerFamilies = useMemo(
    () => Array.from(new Set(activeLayerNotes.map((n) => n.family))),
    [activeLayerNotes],
  )
  const filteredLayerNotes = useMemo(() => {
    const q = noteQuery.trim().toLocaleLowerCase('id')
    return activeLayerNotes.filter((note) => {
      if (noteFamily !== 'all' && note.family !== noteFamily) return false
      if (!q) return true
      const hay = `${note.name} ${note.shortVibe} ${note.family} ${note.smellsLike ?? ''}`
      return hay.toLocaleLowerCase('id').includes(q)
    })
  }, [activeLayerNotes, noteFamily, noteQuery])

  return (
    <section className="wrap page-section scent-lab-page">
      <div className="scent-lab-head">
        <div>
          <h1>Scent Lab</h1>
          <p>
            Racik parfum 3-layer dengan auto-normalize 100%, harga bibit real-time, dan label
            botol custom.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" type="button" onClick={handleRandomize}>
            <Shuffle size={16} aria-hidden="true" /> Acak Formula
          </Button>
          <Link to="/scentpedia" className="btn btn-ghost">
            Scentpedia
          </Link>
        </div>
      </div>

      {remixSource && (
        <div className="scent-lab-banner" role="status">
          <div>
            <strong>
              Mode Remix dari {remixSource.name} oleh {remixSource.creatorHandle}
            </strong>
            <span className="block text-xs mt-0.5">
              Ubah minimal 1 aroma note ATAU geser komposisi minimal 15% untuk publish ke Community
              Vault.
            </span>
          </div>
          <Button variant="secondary" type="button" onClick={clearRemixMode}>
            Keluar Mode Remix
          </Button>
        </div>
      )}

      {hasOutOfStock && (
        <div className="scent-lab-toast is-danger" role="alert">
          <span>
            Stok Lab Habis untuk: {outOfStockSelected.map((n) => n.name).join(', ')}. Pilih bibit
            pengganti agar racikan bisa dipesan.
          </span>
        </div>
      )}

      <AnimatePresence>
        {toast && (
          <m.div
            className={`scent-lab-toast is-${toast.type}`}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: SILK_EASE }}
          >
            <span>{toast.message}</span>
            <div className="flex items-center gap-3">
              {toast.message.includes('Unified Cart') && (
                <Link to="/cart" className="text-link">
                  Lihat Cart
                </Link>
              )}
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

      <div className="scent-lab-grid">
        <div className="scent-lab-panel">
          <div className="scent-lab-section">
            <div className="scent-lab-section-head">
              <h2>1. Pilih 3 Layer Aroma</h2>
              <span>1 Top / 1 Heart / 1 Base</span>
            </div>

            <div className="layer-tabs" role="tablist" aria-label="Pilih layer aroma">
              {LAYER_META.map((layer) => {
                const selected =
                  layer.key === 'top' ? topNote : layer.key === 'middle' ? midNote : baseNote
                const isSelected = activeLayer === layer.key
                return (
                  <button
                    key={layer.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className="layer-tab"
                    onClick={() => {
                      setActiveLayer(layer.key)
                      setNoteFamily('all')
                      setNoteQuery('')
                    }}
                  >
                    {isSelected && (
                      <m.span
                        layoutId="fng-lab-layer-pill"
                        className="layer-tab-bg"
                        transition={SPRING_SILK_PILL}
                      />
                    )}
                    <span className="layer-tab-top">
                      <span>{layer.label}</span>
                      <span>{composition[layer.key].pct}%</span>
                    </span>
                    <span className="layer-tab-note">{selected?.name ?? '-'}</span>
                  </button>
                )
              })}
            </div>

            <div className="note-picker-toolbar">
              <div className="note-picker-search-row">
                <div className="note-picker-search">
                  <Search size={14} aria-hidden="true" />
                  <input
                    type="text"
                    aria-label="Cari bibit pada layer aktif"
                    placeholder={`Cari ${activeLayerNotes.length} bibit ${activeLayer === 'top' ? 'Top' : activeLayer === 'middle' ? 'Heart' : 'Base'}...`}
                    value={noteQuery}
                    onChange={(e) => setNoteQuery(e.target.value)}
                  />
                  {noteQuery.trim() && (
                    <button
                      type="button"
                      className="note-picker-clear"
                      aria-label="Hapus pencarian bibit"
                      onClick={() => setNoteQuery('')}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
                <span className="note-picker-count tabular-nums" aria-live="polite">
                  {filteredLayerNotes.length}/{activeLayerNotes.length}
                </span>
              </div>

              <div className="note-picker-families" role="group" aria-label="Filter family bibit">
                <button
                  type="button"
                  className="note-family-pill"
                  aria-pressed={noteFamily === 'all'}
                  onClick={() => setNoteFamily('all')}
                >
                  {noteFamily === 'all' && (
                    <m.span
                      layoutId="fng-lab-family-pill"
                      className="note-family-pill-bg"
                      transition={SPRING_SILK_PILL}
                    />
                  )}
                  <span>Semua ({activeLayerNotes.length})</span>
                </button>
                {activeLayerFamilies.map((fam) => {
                  const isActive = noteFamily === fam
                  return (
                    <button
                      key={fam}
                      type="button"
                      className="note-family-pill"
                      aria-pressed={isActive}
                      onClick={() => setNoteFamily(isActive ? 'all' : fam)}
                    >
                      {isActive && (
                        <m.span
                          layoutId="fng-lab-family-pill"
                          className="note-family-pill-bg"
                          transition={SPRING_SILK_PILL}
                        />
                      )}
                      <span>{fam}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="note-picker-tray-wrap">
              <div className="note-picker-tray" role="tabpanel">
                {filteredLayerNotes.length > 0 ? (
                  <div className="note-picker-grid">
                    {filteredLayerNotes.map((note) => {
                      const isSelected = composition[activeLayer].noteId === note.id
                      return (
                        <button
                          key={note.id}
                          type="button"
                          className={`note-option ${!note.inStock ? 'is-out' : ''}`}
                          aria-pressed={isSelected}
                          disabled={!note.inStock}
                          onClick={() => handleSelectNote(activeLayer, note)}
                        >
                          <div className="note-option-row1">
                            <span className="note-option-title">
                              <span
                                className="note-swatch-reveal"
                                style={{ background: note.colorHex }}
                                aria-hidden="true"
                              />
                              <span className="note-option-name">{note.name}</span>
                              {isSelected && (
                                <Check
                                  size={13}
                                  weight="bold"
                                  className="note-option-check"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                            <span className="note-option-meta-right">
                              {!note.inStock ? (
                                <span className="fng-status-badge is-danger">
                                  <span className="fng-status-dot" aria-hidden="true" />
                                  Habis
                                </span>
                              ) : note.tier === 'reserve' ? (
                                <span className="fng-editorial-pill">Reserve</span>
                              ) : note.tier === 'artisan' ? (
                                <span className="fng-editorial-pill">Artisan</span>
                              ) : null}
                              <strong className="note-option-price tabular-nums">
                                {formatRupiah(note.pricePerMl)}/ml
                              </strong>
                            </span>
                          </div>
                          <div className="note-option-row2">
                            <span className="note-option-vibe">{note.shortVibe}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted py-6 text-center">
                    Tidak ada bibit yang cocok. Coba kata kunci lain atau pilih Semua.
                  </p>
                )}
              </div>
            </div>

            {activePairingNotes.length > 0 && (
              <div className="lab-pairing-hint" role="note" aria-label="Saran pasangan aroma">
                <span className="lab-pairing-label">Serasi dengan</span>
                <div className="lab-pairing-list">
                  {activePairingNotes.map((paired, idx) => (
                    <span key={paired.id} className="lab-pairing-item">
                      {idx > 0 && (
                        <span className="lab-pairing-sep" aria-hidden="true">
                          /
                        </span>
                      )}
                      <button
                        type="button"
                        className="lab-pairing-btn"
                        disabled={!paired.inStock}
                        onClick={() => {
                          if (!paired.inStock) return
                          handleSelectNote(paired.layer, paired)
                          setActiveLayer(paired.layer)
                          setNoteFamily('all')
                          setNoteQuery('')
                        }}
                      >
                        <span
                          className="fng-olfactive-dot"
                          style={{ backgroundColor: paired.colorHex }}
                          aria-hidden="true"
                        />
                        <span>{paired.name}</span>
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="scent-lab-section">
            <div className="scent-lab-section-head">
              <h2>2. Proporsi Piramida</h2>
              <span>
                {composition.top.pct + composition.middle.pct + composition.base.pct}% (
                {pricing.totalEssenceMl.toFixed(2)} ml bibit)
              </span>
            </div>

            <div className="slider-list">
              {LAYER_META.map((layer) => {
                const guard = PRICING_CONFIG.pyramidGuardrails[layer.key]
                const slot = composition[layer.key]
                const note =
                  layer.key === 'top' ? topNote : layer.key === 'middle' ? midNote : baseNote
                const layerPrice = pricing.layers[layer.key]
                const sliderFillPct = Math.round(
                  ((slot.pct - guard.min) / Math.max(1, guard.max - guard.min)) * 100,
                )

                return (
                  <div className="slider-row" key={layer.key}>
                    <div className="slider-row-head">
                      <label htmlFor={`slider-${layer.key}`} className="slider-row-name">
                        <span className="editorial-eyebrow">{layer.shortLabel}</span>
                        <span>{note?.name}</span>
                      </label>
                      <span className="slider-row-values">
                        <strong>{slot.pct}%</strong>
                        <span>({layerPrice.ml.toFixed(2)} ml)</span>
                      </span>
                    </div>
                    <input
                      id={`slider-${layer.key}`}
                      type="range"
                      min={guard.min}
                      max={guard.max}
                      step={1}
                      value={slot.pct}
                      className="pyramid-range"
                      style={{ '--slider-fill': `${sliderFillPct}%` } as React.CSSProperties}
                      onChange={(e) => handleSliderChange(layer.key, Number(e.target.value))}
                    />
                  </div>
                )
              })}
            </div>
          </div>

          <div className="scent-lab-section">
            <div className="scent-lab-section-head">
              <h2>3. Ukuran Botol &amp; Konsentrasi</h2>
              <span>Harga menyesuaikan volume bibit</span>
            </div>

            <div className="choice-grid-3" role="group" aria-label="Pilih ukuran botol">
              {bottleSizes.map((b) => {
                const active = sizeMl === b.sizeMl
                return (
                  <button
                    key={b.sizeMl}
                    type="button"
                    className="choice-card"
                    aria-pressed={active}
                    onClick={() => setSizeMl(b.sizeMl)}
                  >
                    {active && (
                      <m.span
                        layoutId="fng-lab-size-pill"
                        className="choice-card-bg"
                        transition={SPRING_SILK_PILL}
                      />
                    )}
                    <strong>{b.sizeMl} ml</strong>
                    <span>Base {formatRupiah(b.basePrice)}</span>
                  </button>
                )
              })}
            </div>

            <div className="choice-grid-3" role="group" aria-label="Pilih konsentrasi parfum">
              {PRICING_CONFIG.concentrations.map((c) => {
                const active = concentration === c.code
                return (
                  <button
                    key={c.code}
                    type="button"
                    className="choice-card"
                    aria-pressed={active}
                    onClick={() => setConcentration(c.code)}
                  >
                    {active && (
                      <m.span
                        layoutId="fng-lab-conc-pill"
                        className="choice-card-bg"
                        transition={SPRING_SILK_PILL}
                      />
                    )}
                    <strong>
                      {c.code} ({Math.round(c.oilRatio * 100)}%)
                    </strong>
                    <span>{c.longevity}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="scent-lab-section">
            <div className="scent-lab-section-head">
              <h2>4. Label Botol</h2>
              <span>Dicetak langsung pada botol</span>
            </div>

            <div className="bottle-label-grid">
              <Field
                id="lab-label-name"
                label={`Nama Racikan (${labelName.length}/24)`}
                maxLength={24}
                placeholder="Contoh: Senja di Kemang"
                value={labelName}
                error={labelError}
                onChange={(e) => {
                  setLabelName(e.target.value)
                  if (labelError) setLabelError(undefined)
                }}
                required
              />
              <Field
                id="lab-label-subtitle"
                label={`Subjudul (${labelSubtitle.length}/36, opsional)`}
                maxLength={36}
                placeholder="Contoh: Crafted by Rafi"
                value={labelSubtitle}
                onChange={(e) => setLabelSubtitle(e.target.value)}
              />
            </div>
          </div>
        </div>

        <aside className="scent-lab-preview-col" aria-label="Preview botol dan estimasi harga">
          <div className="atelier-stage-card">
            {topNote && midNote && baseNote && (
              <>
                <div className="atelier-stage-sig-bar">
                  <span className="fng-olfactive-sig">
                    <span className="fng-olfactive-dots" aria-hidden="true">
                      <span
                        className="fng-olfactive-dot"
                        style={{ backgroundColor: topNote.colorHex }}
                      />
                      <span
                        className="fng-olfactive-dot"
                        style={{ backgroundColor: midNote.colorHex }}
                      />
                      <span
                        className="fng-olfactive-dot"
                        style={{ backgroundColor: baseNote.colorHex }}
                      />
                    </span>
                    <span className="editorial-eyebrow">Olfactive Signature</span>
                  </span>
                  <span className="fng-conc-tag">{formatConcentrationTag(concentration)}</span>
                </div>
                <BottlePreview
                  labelName={labelName}
                  labelSubtitle={labelSubtitle}
                  sizeMl={sizeMl}
                  concentration={concentration}
                  topColor={topNote.colorHex}
                  middleColor={midNote.colorHex}
                  baseColor={baseNote.colorHex}
                  dominantColor={dominantColor}
                  sprayKey={sprayKey}
                />
                <PyramidVisualizer
                  top={{ note: topNote, pct: composition.top.pct, ml: pricing.layers.top.ml }}
                  middle={{
                    note: midNote,
                    pct: composition.middle.pct,
                    ml: pricing.layers.middle.ml,
                  }}
                  base={{ note: baseNote, pct: composition.base.pct, ml: pricing.layers.base.ml }}
                  activeLayer={activeLayer}
                  onSelectLayer={setActiveLayer}
                />
              </>
            )}

            <div className="price-summary-box">
              <div className="price-total-row">
                <div>
                  <span className="editorial-eyebrow block">Estimasi Total</span>
                  <span className="text-xs text-muted tabular-nums">
                    {sizeMl} ml / {concentration} ({Math.round(pricing.oilRatio * 100)}% bibit)
                  </span>
                </div>
                <strong>
                  <RollingPrice amount={pricing.finalPrice} />
                </strong>
              </div>

              <button
                type="button"
                className="price-breakdown-toggle"
                aria-expanded={showBreakdown}
                onClick={() => setShowBreakdown((v) => !v)}
              >
                <span>Rincian Harga</span>
                <CaretDown
                  size={15}
                  aria-hidden="true"
                  className={`price-breakdown-caret ${showBreakdown ? 'is-open' : ''}`}
                />
              </button>

              <AnimatePresence initial={false}>
                {showBreakdown && (
                  <m.div
                    key="price-breakdown"
                    className="price-breakdown-motion"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: SILK_EASE }}
                  >
                    <div className="price-breakdown-list">
                      <div className="price-breakdown-row">
                        <span>Base Package (Botol + Pelarut + Label)</span>
                        <strong>{formatRupiah(pricing.basePackagePrice)}</strong>
                      </div>
                      {(['top', 'middle', 'base'] as NoteLayer[]).map((layerKey) => {
                        const row = pricing.layers[layerKey]
                        return (
                          <div className="price-breakdown-row" key={layerKey}>
                            <span className="price-breakdown-label">
                              <span className="price-breakdown-note-name">{row.noteName}</span>{' '}
                              <span className="price-breakdown-note-calc">
                                ({row.ml.toFixed(2)} ml × {formatRupiah(row.pricePerMl)}/ml)
                              </span>
                            </span>
                            <strong>{formatRupiah(row.cost)}</strong>
                          </div>
                        )
                      })}
                      <div
                        className="price-breakdown-row"
                        style={{ paddingTop: 6, borderTop: '1px solid var(--color-line)' }}
                      >
                        <span>Dibulatkan ke Rp 500 terdekat</span>
                        <strong>{formatRupiah(pricing.finalPrice)}</strong>
                      </div>
                    </div>
                  </m.div>
                )}
              </AnimatePresence>

              <div className="lab-actions">
                <Button type="button" onClick={handleAddToCart} disabled={hasOutOfStock}>
                  {justAdded ? (
                    <>
                      <Check size={17} aria-hidden="true" /> Ditambahkan
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={17} aria-hidden="true" />
                      {hasOutOfStock ? 'Sebagian Bibit Habis' : 'Tambah ke Keranjang'}
                    </>
                  )}
                </Button>

                <div className="lab-actions-secondary">
                  <Button type="button" variant="secondary" onClick={handleSaveFormula}>
                    <Bookmark size={16} aria-hidden="true" /> Simpan
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleOpenPublish}
                    disabled={hasOutOfStock}
                  >
                    <Sparkle size={16} aria-hidden="true" /> Publish
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="lab-mobile-sticky-bar" role="region" aria-label="Ringkasan cepat Scent Lab">
        <div className="lab-mobile-sticky-price">
          <span className="editorial-eyebrow">Estimasi</span>
          <strong>
            <RollingPrice amount={pricing.finalPrice} />
          </strong>
        </div>
        <Button
          type="button"
          onClick={handleAddToCart}
          disabled={hasOutOfStock}
          className="lab-mobile-sticky-cta"
        >
          {justAdded ? (
            <>
              <Check size={16} aria-hidden="true" /> Ditambahkan
            </>
          ) : (
            <>
              <ShoppingBag size={16} aria-hidden="true" />
              {hasOutOfStock ? 'Bibit Habis' : 'Tambah ke Keranjang'}
            </>
          )}
        </Button>
      </div>

      <PublishBlendModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        labelName={labelName.trim() || 'Racikan Custom'}
        composition={composition}
        sizeMl={sizeMl}
        concentration={concentration}
        notes={notes}
        remixSource={remixSource}
        onConfirm={handleConfirmPublish}
      />
    </section>
  )
}