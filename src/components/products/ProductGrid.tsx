'use client'

import { useState, memo } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { Eye, SearchX } from 'lucide-react'
import { Product } from '@/types'
import { formatPrice } from '@/lib/utils'
import { StarRating, formatReviewCount } from '@/components/ui/StarRating'
import { ProductCardCarousel } from './ProductCardCarousel'
import { ProductShareButton } from './ProductShareButton'
import { cn } from '@/lib/utils'
import {
  PRODUCT_GRID_CLASSES,
  ProductGridSkeleton,
  ProductModalSkeleton,
} from '@/components/skeletons/PageSkeletons'

// The quick-view modal is large (gallery, tabs, reviews) and only opens on
// click, so keep it out of the storefront's initial bundle.
const ProductModal = dynamic(
  () => import('./ProductModal').then((m) => m.ProductModal),
  { ssr: false, loading: () => <ProductModalSkeleton /> }
)

// ── Rank labels (top five products in the shop) ───────────────────────────────

const RANK_LABELS: Record<number, string> = {
  1: 'Best seller',
  2: 'Top pick',
  3: 'Popular',
  4: 'Trending',
  5: 'Trending',
}

const tag =
  'px-2 py-1 text-[11px] font-medium uppercase leading-none tracking-wide'

const GRID = PRODUCT_GRID_CLASSES

interface ProductGridProps {
  products: Product[]
  shopId: string
  shopToken?: string
  /** The shop's public slug. Shared product links use it so they never depend on a seller's tracked shop link. */
  shopSlug?: string
  isLoading?: boolean
}

function discountPercent(product: Product): number | null {
  if (product.salePrice == null || product.price <= 0 || product.salePrice >= product.price) return null
  return Math.round((1 - product.salePrice / product.price) * 100)
}

function ProductGridComponent({ products, shopToken, shopSlug, isLoading }: ProductGridProps) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  if (isLoading) return <ProductGridSkeleton />

  if (products.length === 0) {
    return (
      <div className="border-y border-gray-200 px-6 py-16 text-center dark:border-slate-800">
        <SearchX className="mx-auto mb-4 h-7 w-7 text-gray-400 dark:text-slate-500" strokeWidth={1.5} aria-hidden="true" />
        <p className="text-lg font-medium text-gray-900 dark:text-slate-100">No products found</p>
        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Try a different search or browse another category.
        </p>
      </div>
    )
  }

  return (
    <>
      <div className={GRID}>
        {products.map((product) => {
          const discount = discountPercent(product)
          const outOfStock = product.stockQuantity === 0
          const lowStock = product.stockQuantity > 0 && product.stockQuantity < 5
          const hasRank = product.shopRank != null && product.shopRank >= 1 && product.shopRank <= 5
          const reviewCount = product.reviewCount ?? 0

          return (
            <div key={product.id} className="group flex flex-col">
              {/* ── Image area ── */}
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-gray-100 dark:bg-slate-900">
                <div className={cn('h-full w-full', outOfStock && 'opacity-60')}>
                  <ProductCardCarousel
                    images={product.images}
                    thumbnail={product.thumbnailUrl}
                    productName={product.name}
                    onCardClick={() => setSelectedProduct(product)}
                    key={`carousel-${product.id}`}
                  />
                </div>

                {/* Top-left: sale, rank and stock labels */}
                <div className="pointer-events-none absolute left-0 top-3 flex flex-col items-start gap-1">
                  {discount != null && (
                    <span className={cn(tag, 'bg-red-700 text-white')}>-{discount}%</span>
                  )}
                  {hasRank && (
                    <span className={cn(tag, 'bg-white text-gray-900')}>
                      {RANK_LABELS[product.shopRank!]}
                    </span>
                  )}
                  {outOfStock && (
                    <span className={cn(tag, 'bg-gray-900 text-white')}>Sold out</span>
                  )}
                </div>

                {/* Top-right: share this product */}
                <ProductShareButton
                  variant="icon"
                  productId={product.id}
                  productName={product.name}
                  shopToken={shopSlug || shopToken}
                  className="absolute right-2 top-2"
                />

                {/* Quick view — appears on hover (always visible on touch screens) */}
                <button
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className="absolute inset-x-0 bottom-0 inline-flex items-center justify-center gap-1.5 bg-white/95 py-2.5 text-xs font-medium uppercase tracking-wide text-gray-900 transition-opacity duration-200 hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 dark:bg-slate-950/90 dark:text-white dark:hover:bg-slate-950"
                >
                  <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Quick view
                </button>
              </div>

              {/* ── Content ── */}
              <div className="flex flex-1 flex-col gap-1 pt-3">
                <Link
                  href={`/${shopToken}/products/${product.id}`}
                  className="!text-gray-900 hover:underline hover:underline-offset-4 dark:!text-slate-100"
                >
                  <h3 className="line-clamp-2 text-sm leading-snug">{product.name}</h3>
                </Link>

                {/* Pricing — crossed-out original + sale price when on offer */}
                <div className="flex flex-wrap items-baseline gap-x-2">
                  {product.salePrice != null ? (
                    <>
                      <span className="text-sm font-medium text-red-700 dark:text-red-400">
                        {formatPrice(product.salePrice)}
                      </span>
                      <span className="text-sm text-gray-500 line-through dark:text-slate-500">
                        {formatPrice(product.price)}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {formatPrice(product.price)}
                    </span>
                  )}
                </div>

                {/* Rating — only once the product has reviews */}
                {reviewCount > 0 && (
                  <div className="flex items-center gap-1">
                    <StarRating rating={product.averageRating ?? 0} size="sm" />
                    <span className="text-xs text-gray-500 dark:text-slate-400">
                      ({formatReviewCount(reviewCount)})
                    </span>
                  </div>
                )}

                {lowStock && (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Only {product.stockQuantity} left
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Product Modal */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          shopToken={shopToken}
          shopSlug={shopSlug}
        />
      )}
    </>
  )
}

export const ProductGrid = memo(ProductGridComponent)
