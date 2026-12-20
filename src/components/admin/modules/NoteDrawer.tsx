import { useState, type FormEvent } from 'react'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import { OCCASION_LIST, SCENT_FAMILIES } from '../../../data/products'
import { PRICING_CONFIG } from '../../../data/seed'
import { validateNoteInput, type NoteField } from '../../../lib/adminInput'
import { useStoreData } from '../../../store/storeData'
import type { NoteLayer, NoteTier, Occasion, PerfumeNote, ScentFamily } from '../../../types'
import { Button } from '../../ui'
import AdminDrawer from '../AdminDrawer'
import { useAdminToast } from '../AdminToast'
import { AdminSwitch, ArchiveDeleteZone, FormField } from '../AdminUi'

const LAYERS: Array<{ key: NoteLayer; label: string }> = [
  { key: 'top', label: 'Top Notes' },
  { key: 'middle', label: 'Heart Notes' },
  { key: 'base', label: 'Base Notes' },
]
const TIERS: Array<{ key: NoteTier; label: string }> = [
  { key: 'essential', label: 'Essential' },
  { key: 'artisan', label: 'Artisan' },
  { key: 'reserve', label: 'Reserve' },
]

interface Draft {
  name: string
  layer: NoteLayer
  family: ScentFamily
  tier: NoteTier
  pricePerMl: string
  colorHex: string
  intensity: string
  inStock: boolean
  shortVibe: string
  description: string
  origin: string
  smellsLike: string
  scentProfile: string
  occasions: Occasion[]
  bestPairings: string[]
}

function toDraft(note: PerfumeNote | null): Draft {
  return {
    name: note?.name ?? '',
    layer: note?.layer ?? 'top',
    family: note?.family ?? 'Fresh',
    tier: note?.tier ?? 'essential',
    pricePerMl: String(note?.pricePerMl ?? PRICING_CONFIG.tiers.essential.pricePerMl),
    colorHex: note?.colorHex ?? '#B8B5AA',
    intensity: String(note?.intensity ?? 3),
    inStock: note?.inStock ?? true,
    shortVibe: note?.shortVibe ?? '',
    description: note?.description ?? '',
    origin: note?.origin ?? '',
    smellsLike: note?.smellsLike ?? '',
    scentProfile: (note?.scentProfile ?? []).join(', '),
    occasions: note?.occasions ?? [],
    bestPairings: note?.bestPairings ?? [],
  }
}

const FIELD_IDS: Record<NoteField, string> = {
  name: 'note-name',
  pricePerMl: 'note-price',
  colorHex: 'note-hex',
  intensity: 'note-intensity',
}

export default function NoteDrawer({
  note,
  onClose,
}: {
  /** null = create a new note */
  note: PerfumeNote | null
  onClose: () => void
}) {
  const { notes, communityBlends, addNote, updateNote, archiveNote, restoreNote, deleteNote } =
    useStoreData()
  const { notify } = useAdminToast()
  const isEdit = note !== null
  const archived = !!note?.archived
  const [draft, setDraft] = useState<Draft>(() => toDraft(note))
  const [errors, setErrors] = useState<Partial<Record<NoteField, string>>>({})
  const [pairingChoice, setPairingChoice] = useState('')

  const patch = (next: Partial<Draft>) => setDraft((d) => ({ ...d, ...next }))

  const pairingCandidates = notes.filter(
    (n) => n.id !== note?.id && !n.archived && !draft.bestPairings.includes(n.id),
  )
  const noteName = (id: string) => notes.find((n) => n.id === id)?.name ?? id
  const usedByBlends = note
    ? communityBlends.filter((b) =>
        [b.composition.top, b.composition.middle, b.composition.base].some((s) => s.noteId === note.id),
      ).length
    : 0

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found = validateNoteInput({
      name: draft.name,
      pricePerMl: Number(draft.pricePerMl),
      colorHex: draft.colorHex,
      intensity: Number(draft.intensity),
    })
    setErrors(found)
    const first = (Object.keys(found) as NoteField[])[0]
    if (first) {
      document.getElementById(FIELD_IDS[first])?.focus()
      return
    }

    const profile = draft.scentProfile
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const fields = {
      name: draft.name.trim(),
      layer: draft.layer,
      family: draft.family,
      tier: draft.tier,
      pricePerMl: Math.round(Number(draft.pricePerMl)),
      colorHex: draft.colorHex.trim(),
      intensity: Number(draft.intensity) as PerfumeNote['intensity'],
      inStock: draft.inStock,
      shortVibe: draft.shortVibe.trim(),
      description: draft.description.trim(),
      origin: draft.origin.trim(),
      smellsLike: draft.smellsLike.trim(),
      scentProfile: profile,
      occasions: draft.occasions,
      bestPairings: draft.bestPairings,
    }

    if (isEdit) {
      updateNote(note.id, fields)
      notify(`Bibit ${fields.name} disimpan.`)
    } else {
      addNote({ ...fields, archived: false })
      notify(`Bibit ${fields.name} ditambahkan.`)
    }
    onClose()
  }

  return (
    <AdminDrawer
      title={isEdit ? `Ubah ${note.name}` : 'Tambah bibit'}
      description="Perubahan langsung tampil di Scent Lab, Scentpedia, Community, dan Cart."
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="note-form">
            {isEdit ? 'Simpan perubahan' : 'Tambah bibit'}
          </Button>
        </>
      }
    >
      <form id="note-form" className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-form-section">
          <FormField id="note-name" label="Nama bibit" error={errors.name}>
            {(aria) => (
              <input {...aria} className="input" value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
            )}
          </FormField>
          <div className="admin-two">
            <FormField id="note-layer" label="Layer">
              {(aria) => (
                <select
                  {...aria}
                  className="input"
                  value={draft.layer}
                  onChange={(e) => patch({ layer: e.target.value as NoteLayer })}
                >
                  {LAYERS.map((l) => (
                    <option key={l.key} value={l.key}>
                      {l.label}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField id="note-tier" label="Tier">
              {(aria) => (
                <select
                  {...aria}
                  className="input"
                  value={draft.tier}
                  onChange={(e) => patch({ tier: e.target.value as NoteTier })}
                >
                  {TIERS.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          </div>
          <FormField id="note-family" label="Scent family">
            {(aria) => (
              <select
                {...aria}
                className="input"
                value={draft.family}
                onChange={(e) => patch({ family: e.target.value as ScentFamily })}
              >
                {SCENT_FAMILIES.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            )}
          </FormField>
          <div className="admin-two">
            <FormField id="note-price" label="Harga per ml (Rp)" error={errors.pricePerMl}>
              {(aria) => (
                <input
                  {...aria}
                  className="input tabular-nums"
                  type="number"
                  inputMode="numeric"
                  min={1000}
                  step={500}
                  value={draft.pricePerMl}
                  onChange={(e) => patch({ pricePerMl: e.target.value })}
                />
              )}
            </FormField>
            <FormField id="note-intensity" label="Intensitas" error={errors.intensity}>
              {(aria) => (
                <select
                  {...aria}
                  className="input"
                  value={draft.intensity}
                  onChange={(e) => patch({ intensity: e.target.value })}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} dari 5
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          </div>
          <FormField id="note-hex" label="Warna swatch" error={errors.colorHex}>
            {(aria) => (
              <div className="admin-color-row">
                <input
                  type="color"
                  aria-label="Pilih warna swatch"
                  className="admin-color-input"
                  value={/^#[0-9a-f]{6}$/i.test(draft.colorHex) ? draft.colorHex : '#B8B5AA'}
                  onChange={(e) => patch({ colorHex: e.target.value.toUpperCase() })}
                />
                <input
                  {...aria}
                  className="input tabular-nums"
                  value={draft.colorHex}
                  maxLength={7}
                  onChange={(e) => patch({ colorHex: e.target.value })}
                />
              </div>
            )}
          </FormField>
          <AdminSwitch
            checked={draft.inStock}
            label="Stok bibit"
            onText="Stok tersedia"
            offText="Stok habis"
            onChange={(next) => patch({ inStock: next })}
          />
        </div>

        <fieldset className="admin-form-section admin-fieldset">
          <legend>Detail Scentpedia</legend>
          <FormField id="note-vibe" label="Ringkasan singkat">
            {(aria) => (
              <input {...aria} className="input" value={draft.shortVibe} onChange={(e) => patch({ shortVibe: e.target.value })} />
            )}
          </FormField>
          <FormField id="note-desc" label="Deskripsi">
            {(aria) => (
              <textarea
                {...aria}
                className="input admin-textarea"
                rows={3}
                value={draft.description}
                onChange={(e) => patch({ description: e.target.value })}
              />
            )}
          </FormField>
          <FormField id="note-origin" label="Asal">
            {(aria) => (
              <input {...aria} className="input" value={draft.origin} onChange={(e) => patch({ origin: e.target.value })} />
            )}
          </FormField>
          <FormField id="note-smells" label="Analogi aroma">
            {(aria) => (
              <input {...aria} className="input" value={draft.smellsLike} onChange={(e) => patch({ smellsLike: e.target.value })} />
            )}
          </FormField>
          <FormField id="note-profile" label="Profil aroma" hint="Pisahkan dengan koma, contoh: segar, hijau, bersih.">
            {(aria) => (
              <input
                {...aria}
                className="input"
                value={draft.scentProfile}
                onChange={(e) => patch({ scentProfile: e.target.value })}
              />
            )}
          </FormField>
          <div className="admin-chip-group" role="group" aria-label="Acara yang cocok">
            {OCCASION_LIST.map((o) => (
              <button
                key={o}
                type="button"
                className="admin-pill"
                aria-pressed={draft.occasions.includes(o)}
                onClick={() =>
                  patch({
                    occasions: draft.occasions.includes(o)
                      ? draft.occasions.filter((x) => x !== o)
                      : [...draft.occasions, o],
                  })
                }
              >
                {o}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="admin-form-section admin-fieldset">
          <legend>Pasangan terbaik</legend>
          {draft.bestPairings.length > 0 && (
            <ul className="admin-chip-list" aria-label="Pasangan terpilih">
              {draft.bestPairings.map((id) => (
                <li key={id} className="admin-chip">
                  <span>{noteName(id)}</span>
                  <button
                    type="button"
                    aria-label={`Hapus pasangan ${noteName(id)}`}
                    onClick={() => patch({ bestPairings: draft.bestPairings.filter((x) => x !== id) })}
                  >
                    <XIcon size={12} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="admin-pair-row">
            <select
              aria-label="Pilih bibit pasangan"
              className="input"
              value={pairingChoice}
              onChange={(e) => setPairingChoice(e.target.value)}
            >
              <option value="">Pilih bibit</option>
              {pairingCandidates.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="secondary"
              disabled={!pairingChoice}
              onClick={() => {
                patch({ bestPairings: [...draft.bestPairings, pairingChoice] })
                setPairingChoice('')
              }}
            >
              Tambah
            </Button>
          </div>
        </fieldset>

        {isEdit && (
          <ArchiveDeleteZone
            archived={archived}
            archiveLabel="Nonaktifkan"
            restoreLabel="Aktifkan kembali"
            description="Nonaktif menyembunyikan bibit dari Scent Lab dan Scentpedia, tetapi racikan lama tetap terbaca. Hapus permanen tidak bisa dibatalkan."
            deleteMessage={`Hapus ${note.name} secara permanen? ${
              usedByBlends > 0
                ? `${usedByBlends} resep komunitas memakai bibit ini dan harganya akan memakai tarif dasar.`
                : 'Tidak ada resep komunitas yang memakainya.'
            }`}
            onArchive={() => {
              archiveNote(note.id)
              notify(`Bibit ${note.name} dinonaktifkan.`)
              onClose()
            }}
            onRestore={() => {
              restoreNote(note.id)
              notify(`Bibit ${note.name} diaktifkan kembali.`)
              onClose()
            }}
            onDelete={() => {
              deleteNote(note.id)
              notify(`Bibit ${note.name} dihapus permanen.`)
              onClose()
            }}
          />
        )}
      </form>
    </AdminDrawer>
  )
}
