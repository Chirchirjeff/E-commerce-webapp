'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useShopHref } from '@/hooks/useShopHref'
import { StorefrontSkeleton } from '@/components/skeletons/PageSkeletons'

/**
 * There is no marketplace homepage — buyers arrive through a shop's link.
 * Send them back to the shop they were last in; if there isn't one on this
 * device, explain how to get to a shop instead of showing a 404.
 */
export default function HomePage() {
  const router = useRouter()
  const shopHref = useShopHref()
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => setHydrated(true), [])
  useEffect(() => {
    if (hydrated && shopHref !== '/') router.replace(shopHref)
  }, [hydrated, shopHref, router])

  if (!hydrated || shopHref !== '/') {
    return <StorefrontSkeleton label="Taking you back to the shop…" />
  }

  return (
    <div className="grid min-h-[70vh] lg:grid-cols-2">
      <div className="flex items-center px-4 py-16 sm:px-10 lg:px-16">
        <div className="max-w-md">
          <h1 className="text-4xl font-medium leading-tight tracking-tight text-gray-900 dark:text-white sm:text-5xl">
            Open a shop link to start shopping
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-gray-600 dark:text-slate-300">
            Shops on Quzaurban are reached through the link the seller shares with you. Open that link again to continue shopping.
          </p>
        </div>
      </div>

      <figure className="relative min-h-[18rem]">
        <Image
          src="/images/maasai-market.jpg"
          alt="Rows of stalls selling clothes, bags and crafts at a Maasai Market in Nairobi"
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
        <figcaption className="absolute bottom-0 right-0 bg-black/60 px-2 py-1 text-[11px] text-white">
          Photo: Aliceinthealice / Wikimedia Commons, CC BY 4.0
        </figcaption>
      </figure>
    </div>
  )
}
