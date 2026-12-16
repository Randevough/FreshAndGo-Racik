import { useState } from 'react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { MinusIcon as Minus } from '@phosphor-icons/react/dist/csr/Minus'
import { PlusIcon as Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { resolveProductImage } from '../lib/media'
import type { Product } from '../types'

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) {
  return <button className={`btn btn-${variant} ${className}`} {...props} />
}

export function Field({
  label,
  id,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; error?: string }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        className="input"
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="text-danger text-sm">
          {error}
        </p>
      )}
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {children}
    </div>
  )
}

export function QuantityControl({
  value,
  onChange,
  disabled = false,
  label = 'Jumlah botol',
}: {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
  label?: string
}) {
  return (
    <div className="quantity-control">
      <button
        type="button"
        aria-label={`Kurangi ${label.toLowerCase()}`}
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus aria-hidden="true" size={16} />
      </button>
      <input
        aria-label={label}
        type="number"
        min="1"
        max="99"
        step="1"
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const next = Number(e.target.value)
          if (Number.isSafeInteger(next) && next > 0 && next <= 99) onChange(next)
        }}
      />
      <button
        type="button"
        aria-label={`Tambah ${label.toLowerCase()}`}
        disabled={disabled || value >= 99}
        onClick={() => onChange(value + 1)}
      >
        <Plus aria-hidden="true" size={16} />
      </button>
    </div>
  )
}

export function ProductImage({
  product,
  className = '',
  compact = false,
}: {
  product: Product
  className?: string
  compact?: boolean
}) {
  const [failedSources, setFailedSources] = useState<string[]>([])
  const resolved = resolveProductImage(product)
  const source = !failedSources.includes(resolved.src) ? resolved.src : undefined
  const illustrative = !!source && resolved.illustrative

  return (
    <div
      className={`product-image ${illustrative ? 'is-placeholder' : ''} ${className}`}
      style={{ '--product-tint': product.colors[0] } as React.CSSProperties}
    >
      {source ? (
        <img
          src={source}
          alt={illustrative ? `Ilustrasi botol ${product.name}` : product.name}
          loading="eager"
          decoding="async"
          onError={() => setFailedSources((previous) => [...previous, source])}
        />
      ) : (
        <div
          className="flex flex-col items-center justify-center gap-2 text-center"
          style={{
            width: '100%',
            height: '100%',
            background: `linear-gradient(155deg, color-mix(in srgb, ${product.colors[0]} 22%, #FAF9F5), #EFECE4)`,
          }}
        >
          <svg
            width={compact ? 42 : 56}
            height={compact ? 58 : 76}
            viewBox="0 0 56 76"
            fill="none"
            aria-hidden="true"
          >
            <rect x="21" y="4" width="14" height="10" rx="2" fill="#111210" />
            <rect x="24" y="14" width="8" height="7" fill="#D5D2C6" />
            <rect
              x="10"
              y="21"
              width="36"
              height="49"
              rx="6"
              fill="#FFFFFF"
              fillOpacity="0.82"
              stroke="#111210"
              strokeWidth="1.5"
            />
            <rect
              x="13"
              y="36"
              width="30"
              height="31"
              rx="3"
              fill={product.colors[0]}
              fillOpacity="0.55"
            />
            <rect
              x="16"
              y="32"
              width="24"
              height="18"
              rx="2"
              fill="#FAF9F5"
              stroke="#E6E4DC"
              strokeWidth="1"
            />
          </svg>
          <span>{compact ? product.family : 'Signature Eau de Parfum'}</span>
          {!compact && <strong>{product.name}</strong>}
        </div>
      )}
    </div>
  )
}
