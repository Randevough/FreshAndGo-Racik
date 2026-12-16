import { m } from 'framer-motion'
import { ArrowUpRightIcon as ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight'
import { Link } from 'react-router-dom'
import { SILK_EASE } from '../lib/motion'
import type { Product } from '../types'
import { formatMl, formatPrice, getStartingVariant, getVariantPrice, isPromoActive } from '../lib/pricing'
import { useNow } from '../lib/useNow'
import { ProductImage } from './ui'

export default function ProductCard({
  product,
  catalog = false,
  index = 0,
}: {
  product: Product
  catalog?: boolean
  index?: number
}) {
  const now = useNow()
  const variant = getStartingVariant(product, now)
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
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.22,
          delay: Math.min(index, 5) * 0.035,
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
          <span className="product-tag">{product.concentration}</span>
        </Link>
        <div className="catalog-card-body">
          <p className="catalog-card-gender editorial-eyebrow">
            {product.family} / {product.gender}
          </p>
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
        <span className="product-tag">{product.concentration}</span>
      </Link>
      <div className="product-card-meta editorial-eyebrow">
        <span>{product.family} / {product.gender}</span>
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