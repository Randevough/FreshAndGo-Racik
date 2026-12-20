import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArchiveIcon } from '@phosphor-icons/react/dist/csr/Archive'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { TrashIcon } from '@phosphor-icons/react/dist/csr/Trash'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import { getOrderStatusLabel, getOrderStatusTone } from '../../lib/orderStatus'
import type { OrderStatus } from '../../types'

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`fng-status-badge ${getOrderStatusTone(status)}`}>
      <span className="fng-status-dot" aria-hidden="true" />
      {getOrderStatusLabel(status)}
    </span>
  )
}

export function AdminSwitch({
  checked,
  onChange,
  label,
  onText,
  offText,
  disabled,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  /** Accessible name. Defaults to the visible state text. */
  label: string
  onText?: string
  offText?: string
  disabled?: boolean
}) {
  const stateText = checked ? onText : offText
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className="admin-switch"
      onClick={() => onChange(!checked)}
    >
      <span className="admin-switch-track" aria-hidden="true" />
      {stateText && <span className="admin-switch-text">{stateText}</span>}
    </button>
  )
}

export function AdminSearch({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string
  onChange: (next: string) => void
  label: string
  placeholder: string
}) {
  return (
    <div className="admin-search">
      <MagnifyingGlassIcon size={16} aria-hidden="true" className="admin-search-icon" />
      <input
        type="search"
        className="input admin-search-input"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          className="admin-search-clear"
          aria-label="Hapus pencarian"
          onClick={() => onChange('')}
        >
          <XIcon size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<{ key: T; label: string }>
  value: T
  onChange: (next: T) => void
  label: string
}) {
  return (
    <div className="admin-pills" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          className="admin-pill"
          aria-pressed={value === option.key}
          onClick={() => onChange(option.key)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function AdminToolbar({ children }: { children: ReactNode }) {
  return <div className="admin-toolbar">{children}</div>
}

/**
 * Two-step inline confirmation. Arming moves focus to the safe "Batal" button;
 * Escape disarms without closing a parent drawer.
 */
export function InlineConfirm({
  triggerLabel,
  message,
  confirmLabel,
  onConfirm,
  tone = 'danger',
  triggerIcon,
}: {
  triggerLabel: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  tone?: 'danger' | 'default'
  triggerIcon?: ReactNode
}) {
  const [armed, setArmed] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const wasArmed = useRef(false)

  useEffect(() => {
    if (armed) cancelRef.current?.focus()
    else if (wasArmed.current) triggerRef.current?.focus()
    wasArmed.current = armed
  }, [armed])

  if (!armed) {
    return (
      <button
        type="button"
        ref={triggerRef}
        className={`btn btn-secondary admin-confirm-trigger${tone === 'danger' ? ' is-danger' : ''}`}
        onClick={() => setArmed(true)}
      >
        {triggerIcon}
        {triggerLabel}
      </button>
    )
  }

  return (
    <div
      className={`admin-confirm${tone === 'danger' ? ' is-danger' : ''}`}
      role="group"
      aria-label={`Konfirmasi: ${triggerLabel}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          setArmed(false)
        }
      }}
    >
      <p>{message}</p>
      <div className="admin-confirm-actions">
        <button type="button" ref={cancelRef} className="btn btn-secondary" onClick={() => setArmed(false)}>
          Batal
        </button>
        <button
          type="button"
          className={`btn admin-confirm-go${tone === 'danger' ? ' is-danger' : ' btn-primary'}`}
          onClick={() => {
            setArmed(false)
            onConfirm()
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  )
}

export interface FieldAria {
  id: string
  'aria-invalid': boolean
  'aria-describedby'?: string
}

/** Label, control, hint and error with consistent ids. The control comes from a render prop. */
export function FormField({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: (aria: FieldAria) => ReactNode
}) {
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        'aria-invalid': !!error,
        'aria-describedby': describedBy || undefined,
      })}
      {hint && (
        <p id={`${id}-hint`} className="admin-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="admin-error">
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Archive (default, reversible) and permanent delete (2-step inline confirm)
 * block used at the bottom of every edit drawer.
 */
export function ArchiveDeleteZone({
  archived,
  archiveLabel = 'Arsipkan',
  restoreLabel = 'Pulihkan dari arsip',
  description,
  deleteMessage,
  deleteTriggerLabel = 'Hapus permanen',
  onArchive,
  onRestore,
  onDelete,
}: {
  archived: boolean
  archiveLabel?: string
  restoreLabel?: string
  description: string
  deleteMessage: string
  deleteTriggerLabel?: string
  onArchive: () => void
  onRestore: () => void
  onDelete: () => void
}) {
  return (
    <section className="admin-form-section admin-danger-zone" aria-label="Arsip dan hapus">
      <h3>Arsip dan hapus</h3>
      <p className="admin-hint">{description}</p>
      <div className="admin-danger-actions">
        {archived ? (
          <button type="button" className="btn btn-secondary" onClick={onRestore}>
            <ArrowCounterClockwiseIcon size={16} aria-hidden="true" /> {restoreLabel}
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={onArchive}>
            <ArchiveIcon size={16} aria-hidden="true" /> {archiveLabel}
          </button>
        )}
        <InlineConfirm
          triggerLabel={deleteTriggerLabel}
          triggerIcon={<TrashIcon size={16} aria-hidden="true" />}
          message={deleteMessage}
          confirmLabel="Ya, hapus permanen"
          onConfirm={onDelete}
        />
      </div>
    </section>
  )
}
