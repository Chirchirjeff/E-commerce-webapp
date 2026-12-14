'use client'

/**
 * CollectionCarousel
 *
 * Renders a single seller collection (Hot deals, New arrivals, …) as a
 * horizontally-scrollable Embla carousel: a plain heading row with prev/next
 * arrows, then product cards in the same style as the main product grid.
 */

import { useCallback, useEffect, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react'
import { ShopCollection, CollectionProduct } from '@/types'
import { cn } from '@/lib/utils'
import { formatPrice } from '@/lib/utils'
import { normalizeProductImages } from '@/lib/image-utils'
import { CollectionsSkeleton } from '@/components/skeletons/PageSkeletons'

// ─── Product card ─────────────────────────────────────────────────────────────

interface CardProps {
  product: CollectionProduct
  shopToken: string
}

const tag =
  'px-2 py-1 text-[11px] font-medium uppercase leading-none tracking-wide'

function CollectionProductCard({ product, shopToken }: CardProps) {
  const images = normalizeProductImages(product.thumbnailUrl, product.images)
  const hasImage = images.length > 0
  const isOutOfStock = product.stockQuantity === 0
  const isLowStock = product.stockQuantity > 0 && product.stockQuantity < 5

  return (
    // Embla slide — each card is a discrete slide
    <div className="embla__slide mr-4 min-w-0 flex-[0_0_200px] sm:mr-5 sm:flex-[0_0_240px]">
      <Link
        href={`/${shopToken}/products/${product.id}`}
        className="block !text-gray-900 dark:!text-slate-100"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-gray-100 dark:bg-slate-900">
          {hasImage ? (
            <Image
              src={images[0]}
              alt={product.name}
              fill
              sizes="240px"
              className={cn('object-cover', isOutOfStock && 'opacity-60')}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-gray-300 dark:text-slate-600">
              <ShoppingBag className="h-10 w-10" strokeWidth={1.5} />
            </div>
          )}

          {isOutOfStock && (
            <span className={cn(tag, 'absolute left-0 top-3 bg-gray-900 text-white')}>Sold out</span>
          )}
        </div>

        <h4 className="mt-3 line-clamp-2 text-sm leading-snug">{product.name}</h4>
      </Link>

      <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
        {product.salePrice != null ? (
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-red-700 dark:text-red-400">{formatPrice(product.salePrice)}</span>
            <span className="font-normal text-gray-500 line-through dark:text-slate-500">{formatPrice(product.price)}</span>
          </span>
        ) : (
          formatPrice(product.price)
        )}
      </p>

      {isLowStock && (
        <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
          Only {product.stockQuantity} left
        </p>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

interface CollectionCarouselProps {
  collection: ShopCollection
  shopId: string
  shopToken: string
}

export function CollectionCarousel({ collection, shopToken }: CollectionCarouselProps) {
  // ── Embla carousel setup ──────────────────────────────────────────────────
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    dragFree: true,
    containScroll: 'trimSnaps',
  })

  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(true)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([])

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelectedIndex(emblaApi.selectedScrollSnap())
    setCanScrollPrev(emblaApi.canScrollPrev())
    setCanScrollNext(emblaApi.canScrollNext())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    setScrollSnaps(emblaApi.scrollSnapList())
    onSelect()
    emblaApi.on('select', onSelect)
    emblaApi.on('reInit', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onSelect)
    }
  }, [emblaApi, onSelect])

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi])
  const scrollTo = useCallback((index: number) => emblaApi?.scrollTo(index), [emblaApi])

  // Don't render empty collections
  if (!collection.products || collection.products.length === 0) return null

  const navBtn =
    'flex h-9 w-9 items-center justify-center border border-gray-300 text-gray-900 transition-colors hover:border-gray-900 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-gray-300 dark:border-slate-700 dark:text-white dark:hover:border-slate-300 dark:disabled:hover:border-slate-700'

  return (
    <section className="w-full" aria-label={`${collection.name} collection`}>
      {/* ── Heading row ────────────────────────────────────────────────────── */}
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-medium tracking-tight text-gray-900 dark:text-white sm:text-2xl">
            {collection.name}
          </h2>
          <p className="mt-1 truncate text-sm text-gray-500 dark:text-slate-400">
            {collection.description
              ? `${collection.description} · ${collection.productCount} items`
              : `${collection.productCount} items`}
          </p>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <button
            onClick={scrollPrev}
            disabled={!canScrollPrev}
            className={navBtn}
            aria-label={`Scroll ${collection.name} left`}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={scrollNext}
            disabled={!canScrollNext}
            className={navBtn}
            aria-label={`Scroll ${collection.name} right`}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── Embla viewport ─────────────────────────────────────────────────── */}
      <div className="embla overflow-hidden" ref={emblaRef}>
        <div className="embla__container flex">
          {collection.products.map((product) => (
            <CollectionProductCard key={product.id} product={product} shopToken={shopToken} />
          ))}
        </div>
      </div>

      {/* ── Page indicators ────────────────────────────────────────────────── */}
      {scrollSnaps.length > 1 && (
        <div className="mt-5 flex gap-1" role="tablist" aria-label="Carousel pages">
          {scrollSnaps.map((_, index) => (
            <button
              key={index}
              role="tab"
              aria-selected={index === selectedIndex}
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => scrollTo(index)}
              className={cn(
                'h-0.5 flex-1 transition-colors',
                index === selectedIndex
                  ? 'bg-gray-900 dark:bg-white'
                  : 'bg-gray-200 hover:bg-gray-400 dark:bg-slate-800 dark:hover:bg-slate-600'
              )}
            />
          ))}
        </div>
      )}
    </section>
  )
}

// ─── Section wrapper that renders all collections ─────────────────────────────

interface CollectionsSectionProps {
  collections: ShopCollection[]
  shopId: string
  shopToken: string
  isLoading?: boolean
}

export function CollectionsSection({
  collections,
  shopId,
  shopToken,
  isLoading,
}: CollectionsSectionProps) {
  if (isLoading) {
    return <CollectionsSkeleton />
  }

  if (!collections || collections.length === 0) return null

  return (
    <div className="space-y-14">
      {collections.map((collection) => (
        <CollectionCarousel
          key={collection.id}
          collection={collection}
          shopId={shopId}
          shopToken={shopToken}
        />
      ))}
    </div>
  )
}
