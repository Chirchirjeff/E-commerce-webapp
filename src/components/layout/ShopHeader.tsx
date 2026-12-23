'use client'

import Image from 'next/image'
import { BadgeCheck } from 'lucide-react'
import { Shop } from '@/types'
import { ShopCover } from './ShopCover'

interface ShopHeaderProps {
  shop: Shop
  productCount?: number
  categoryCount?: number
}

export function ShopHeader({ shop, productCount = 0, categoryCount = 0 }: ShopHeaderProps) {
  const isVerified = shop.verificationStatus === 'ACTIVE'
  const joined = new Date(shop.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
  })

  const facts = [
    productCount > 0 && `${productCount} product${productCount !== 1 ? 's' : ''}`,
    categoryCount > 0 && `${categoryCount} categor${categoryCount !== 1 ? 'ies' : 'y'}`,
    `On Quzaurban since ${joined}`,
  ].filter(Boolean) as string[]

  return (
    <section className="border-b border-gray-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      {/* ── Cover (only when the seller uploaded one) ─────────────────────── */}
      {/* One shape (3:1) on every screen: edge to edge up to the page width,
          centred beyond it, so the banner never grows taller than ~430px. */}
      {shop.coverPhoto && (
        <div className="relative mx-auto aspect-[3/1] w-full max-w-7xl overflow-hidden bg-gray-100 dark:bg-slate-900">
          <ShopCover
            src={shop.coverPhoto}
            alt={`${shop.name} cover photo`}
            sizes="(min-width: 1280px) 1280px, 100vw"
            priority
          />
        </div>
      )}

      {/* ── Identity ──────────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex items-start gap-4 sm:items-center sm:gap-6">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-gray-200 bg-gray-100 dark:border-slate-700 dark:bg-slate-800 sm:h-24 sm:w-24">
            {shop.businessLogo ? (
              <Image
                src={shop.businessLogo}
                alt={`${shop.name} logo`}
                fill
                sizes="96px"
                className="object-cover"
                priority
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-2xl font-medium text-gray-500 dark:text-slate-400 sm:text-4xl">
                {shop.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl font-medium tracking-tight text-gray-900 dark:text-white sm:text-4xl">
                {shop.name}
              </h1>
              {isVerified && (
                <span className="inline-flex items-center gap-1 text-sm text-gray-600 dark:text-slate-300">
                  <BadgeCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Verified seller
                </span>
              )}
            </div>

            {shop.businessDescription && (
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-600 line-clamp-3 dark:text-slate-300 sm:text-base">
                {shop.businessDescription}
              </p>
            )}

            <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">{facts.join(' · ')}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Placeholder shown while the shop resolves. */
export { ShopHeaderSkeleton } from '@/components/skeletons/PageSkeletons'
