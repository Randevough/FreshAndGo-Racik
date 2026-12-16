import { m } from 'framer-motion'
import { ArrowUpRightIcon as ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight'
import { Link } from 'react-router-dom'
import { SILK_EASE } from '../lib/motion'
import type { Product } from '../types'
import { formatMl, formatPrice, getStartingVariant, getVariantPrice, isPromoActive } from '../lib/pricing'
import { formatConcentrationTag } from '../lib/scentPricing'
import { useNow } from '../lib/useNow'
import { ProductImage } from './ui'

function getSignatureDots(colors: string[]): string[] {
  const safe = colors.filter(Boolean)
  if (safe.length >= 3) return safe.slice(0, 3)
  if (safe.length === 2) return [safe[0], safe[1], '#DCDAD0']
  if (safe.length === 1) return [safe[0], '#B8B5AA', '#DCDAD0']
  return ['#111210', '#B8B5AA', '#DCDAD0']
}

export default function ProductCard({
  product,
  catalog = false,
}: {
  product: Product
  catalog?: boolean
  index?: number
}) {
  const now = useNow()
  const variant = getStartingVariant(product, now)
  const concTag = formatConcentrationTag(product.concentration)
  const dots = getSignatureDots(product.colors)
  const price = variant ? (
    <div className="product-card-price tabular-nums">
      <span>Mulai {formatPrice(getVariantPrice(variant, now))}</span>
      <span>/ {formatMl(variant.sizeMl)}</span>
      {isPromoActive(variant, now) && <del>{formatPrice(variant.price)}</del>}
    </div>
  ) : (
    <p className="text-danger text-sm">Sold out</p>
  )

  if (catalog) {
    return (
      <m.article
        layout="position"
        initial={false}
        transition={{
          duration: 0.2,
          ease: SILK_EASE,
        }}
        className="product-card"
      >
        <Link
          to={`/produk/${product.slug}`}
          aria-label={`Lihat ${product.name}`}
          className="product-card-visual"
        >
          <ProductImage product={product} compact />
          <span className="product-tag">{concTag}</span>
        </Link>
        <div className="catalog-card-body">
          <div className="flex items-center justify-between gap-2">
            <span className="fng-olfactive-sig">
              <span className="fng-olfactive-dots" aria-hidden="true">
                {dots.map((hex, i) => (
                  <span
                    key={`${product.id}-dot-${i}`}
                    className="fng-olfactive-dot"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <span className="catalog-card-gender editorial-eyebrow">
                {product.family} / {product.gender}
              </span>
            </span>
          </div>
          <Link to={`/produk/${product.slug}`} className="product-card-title">
            <h3>{product.name}</h3>
            <ArrowUpRight className="arrow-motion arrow-up-right" aria-hidden="true" size={18} />
          </Link>
          <p className="product-card-notes">{product.occasions.slice(0, 2).join(', ')}</p>
          <div className="catalog-card-purchase">
            {price}
            <p className="catalog-card-sizes tabular-nums">
              {product.variants
                .filter((v) => v.available)
                .map((v) => formatMl(v.sizeMl))
                .join(' / ') || 'Belum tersedia'}
            </p>
          </div>
        </div>
      </m.article>
    )
  }

  return (
    <article className="product-card">
      <Link
        to={`/produk/${product.slug}`}
        aria-label={`Lihat ${product.name}`}
        className="product-card-visual"
      >
        <ProductImage product={product} compact />
        <span className="product-tag">{concTag}</span>
      </Link>
      <div className="product-card-meta">
        <span className="fng-olfactive-sig">
          <span className="fng-olfactive-dots" aria-hidden="true">
            {dots.map((hex, i) => (
              <span
                key={`${product.id}-home-dot-${i}`}
                className="fng-olfactive-dot"
                style={{ backgroundColor: hex }}
              />
            ))}
          </span>
          <span className="editorial-eyebrow">
            {product.family} / {product.gender}
          </span>
        </span>
      </div>
      <Link to={`/produk/${product.slug}`} className="product-card-title">
        <h3>{product.name}</h3>
        <ArrowUpRight className="arrow-motion arrow-up-right" aria-hidden="true" size={19} />
      </Link>
      <p className="product-card-notes">{product.notes.top}</p>
      {price}
    </article>
  )
}