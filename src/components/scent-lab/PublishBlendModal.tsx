import { useState, type FormEvent } from 'react'
import { Button } from '../ui'
import ModalShell from '../ModalShell'
import { validateRemixComposition } from '../../lib/checkout'
import type {
  BlendComposition,
  BottleSizeMl,
  CommunityBlend,
  ConcentrationCode,
  Occasion,
  PerfumeNote,
} from '../../types'
import '../auth/auth.css'

const OCCASIONS: Occasion[] = ['Daily', 'Office', 'Date Night', 'Sport / Outdoor', 'Formal']

interface PublishBlendModalProps {
  open: boolean
  onClose: () => void
  labelName: string
  composition: BlendComposition
  sizeMl: BottleSizeMl
  concentration: ConcentrationCode
  notes: PerfumeNote[]
  remixSource: CommunityBlend | null
  onConfirm: (payload: { description: string; occasion: Occasion }) => void
}

export default function PublishBlendModal({
  open,
  onClose,
  labelName,
  composition,
  sizeMl,
  concentration,
  notes,
  remixSource,
  onConfirm,
}: PublishBlendModalProps) {
  const [description, setDescription] = useState('')
  const [occasion, setOccasion] = useState<Occasion>('Daily')
  const [error, setError] = useState<string | null>(null)

  const remixValidation = remixSource
    ? validateRemixComposition(remixSource.composition, composition)
    : null

  const topNote = notes.find((n) => n.id === composition.top.noteId)
  const midNote = notes.find((n) => n.id === composition.middle.noteId)
  const baseNote = notes.find((n) => n.id === composition.base.noteId)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (remixValidation && !remixValidation.valid) {
      setError(remixValidation.reason)
      return
    }
    const trimmed = description.trim()
    if (trimmed.length < 10) {
      setError('Tulis deskripsi singkat racikan minimal 10 karakter.')
      return
    }
    setError(null)
    onConfirm({ description: trimmed.slice(0, 160), occasion })
    setDescription('')
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="publish-modal-title"
      title="Publikasikan ke Community Vault"
      subtitle="Dapatkan +Rp 10.000 Creator Credit setiap botol racikanmu dibeli orang lain."
      closeLabel="Tutup modal publikasi"
    >
      <div
        className="p-3 rounded-xl text-xs grid gap-1"
        style={{ background: 'var(--color-paper)', border: '1px solid var(--color-line)' }}
      >
        <strong className="text-sm">{labelName}</strong>
        <span className="text-muted tabular-nums">
          {sizeMl} ml / {concentration}
        </span>
        <span className="text-muted tabular-nums">
          {composition.top.pct}% {topNote?.name}, {composition.middle.pct}% {midNote?.name},{' '}
          {composition.base.pct}% {baseNote?.name}
        </span>
        {remixSource && (
          <span
            className="inline-flex w-fit px-2 py-0.5 rounded-[6px] font-semibold mt-1"
            style={{
              background: 'var(--color-surface-muted)',
              color: 'var(--color-muted)',
              border: '1px solid var(--color-line)',
            }}
          >
            Remix dari {remixSource.name} ({remixSource.creatorHandle})
          </span>
        )}
      </div>

      {remixValidation && !remixValidation.valid && (
        <div className="scent-lab-toast is-danger" role="alert">
          <span>{remixValidation.reason}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="publish-desc">
            Deskripsi singkat racikan ({description.length}/160)
          </label>
          <textarea
            id="publish-desc"
            className="input"
            rows={3}
            maxLength={160}
            placeholder="Ceritakan karakter aroma atau suasana yang cocok untuk racikan ini..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label>Cocok untuk Occasion</label>
          <div className="occasion-pill-row" role="group" aria-label="Pilih occasion">
            {OCCASIONS.map((item) => (
              <button
                key={item}
                type="button"
                className="occasion-pill"
                aria-pressed={occasion === item}
                onClick={() => setOccasion(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 mt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={Boolean(remixValidation && !remixValidation.valid)}>
            Publikasikan Sekarang
          </Button>
        </div>
      </form>
    </ModalShell>
  )
}