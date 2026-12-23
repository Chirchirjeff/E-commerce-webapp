'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, BadgeCheck } from 'lucide-react'
import { ImageGallery } from '@/components/products/ImageGallery'
import { AddToCartForm } from '@/components/products/AddToCartForm'
import { ProductSpecifications } from '@/components/products/ProductSpecifications'
import { ProductShareButton } from '@/components/products/ProductShareButton'
import { ProductGrid } from '@/components/products/ProductGrid'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { productsAPI } from '@/lib/api'
import { effectivePrice, formatPrice } from '@/lib/utils'
import { useShop, isVerifiedShop } from '@/hooks/useShop'
import { Product, ProductDetail } from '@/types'
import { captureUtmParams } from '@/lib/utmParams'
import { ProductDetailSkeleton } from '@/components/skeletons/PageSkeletons'

export default function ProductDetailsPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const token = params.token as string
  const productId = params.productId as string

  // Fetch product details
  const {
    data: product,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['product', productId],
    queryFn: async () => {
      const response = await productsAPI.getOne(productId)
      return response.data as ProductDetail
    },
    enabled: !!productId,
  })

  // Shop name / verified badge for the Buy Now sheet (cached from the storefront)
  const { data: fetchedShop } = useShop(product && !product.shop ? token : undefined)
  const shop = product?.shop ?? fetchedShop

  // A shared product link lands here directly, so the product's own shop slug
  // (not whatever is in the URL) is the way back out to the whole shop.
  const shopSlug = shop?.slug || token
  const shopHref = `/${shopSlug}`

  // Shared product links carry utm_* tags: record where the visitor came from.
  const shopId = product?.shopId
  useEffect(() => {
    if (!shopId) return
    captureUtmParams(searchParams.toString(), { shopId, fallbackSource: true })
  }, [searchParams, shopId])

  // A few more products from the same shop, shown under the product
  const { data: moreProducts } = useQuery({
    queryKey: ['shop-products', shopId],
    queryFn: async () => {
      const response = await productsAPI.getByShop(shopId as string)
      return response.data as Product[]
    },
    enabled: !!shopId,
    staleTime: 60_000,
  })
  const otherProducts = (moreProducts || []).filter((p) => p.id !== productId).slice(0, 4)

  // The mobile sticky buy bar is fixed to the bottom — pad the page while it shows
  const [stickyBarVisible, setStickyBarVisible] = useState(false)

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <svg
            className="w-16 h-16 mx-auto text-red-500 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Product Not Found</h1>
          <p className="text-gray-600 mb-4">
            The product you&apos;re looking for doesn&apos;t exist.
          </p>
          <Link href={`/${token}`}>
            <Button>Back to Shop</Button>
          </Link>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return <ProductDetailSkeleton />
  }

  if (!product) {
    return null
  }

  const allImages = product.images && Array.isArray(product.images)
    ? product.images
    : []

  return (
    <div
      className={`bg-gray-50 min-h-screen ${
        stickyBarVisible ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-2 text-sm">
          <Link href={shopHref} className="text-primary-600 hover:text-primary-700">
            {shop?.name || 'Shop'}
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-gray-600">{product.name}</span>
        </div>

        {/* Product Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Left Column: Images */}
          <div className="bg-white rounded-lg p-4 lg:p-6">
            <ImageGallery
              images={allImages}
              thumbnail={product.thumbnailUrl}
              productName={product.name}
            />
          </div>

          {/* Right Column: Details */}
          <div className="space-y-6">
            {/* Title & Price */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                {product.name}
              </h1>

              <div className="flex items-center gap-4 mb-4">
                <span className="text-4xl font-bold text-primary-600">
                  {formatPrice(effectivePrice(product))}
                </span>
                {effectivePrice(product) < product.price && (
                  <span className="text-xl text-gray-400 line-through">
                    {formatPrice(product.price)}
                  </span>
                )}
                {product.stockQuantity > 0 && (
                  <Badge variant="success">In Stock</Badge>
                )}
                {product.stockQuantity === 0 && (
                  <Badge variant="danger">Out of Stock</Badge>
                )}
              </div>

              {/* Stock */}
              <div className="text-sm text-gray-600">
                {product.stockQuantity > 0 ? (
                  <p>{product.stockQuantity} items available</p>
                ) : (
                  <p className="text-red-600">Out of stock</p>
                )}
              </div>
            </div>

            {/* Add to Cart Form */}
            <div className="bg-white rounded-lg p-6 border border-gray-200">
              <AddToCartForm
                product={product}
                shopToken={token}
                shopName={shop?.name}
                shopVerified={isVerifiedShop(shop)}
                onStickyBarChange={setStickyBarVisible}
              />
            </div>

            {/* Share Product Button */}
            <div className="bg-white rounded-lg p-6 border border-gray-200">
              <ProductShareButton
                productId={product.id}
                productName={product.name}
                shopToken={shopSlug}
                // This page's cards stay white in dark mode, so keep the button dark-on-light.
                className="dark:border-gray-300 dark:text-gray-700 dark:hover:bg-gray-50"
              />
            </div>

            {/* Seller: the way out from a single shared product to the whole shop */}
            {shop && (
              <Link
                href={shopHref}
                className="group flex items-center gap-4 rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:border-gray-400"
              >
                <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-100 text-lg font-medium text-gray-500">
                  {shop.businessLogo ? (
                    <Image
                      src={shop.businessLogo}
                      alt=""
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    shop.name.charAt(0).toUpperCase()
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-gray-500">Sold by</span>
                  <span className="flex items-center gap-1.5 font-medium text-gray-900">
                    <span className="truncate">{shop.name}</span>
                    {isVerifiedShop(shop) && (
                      <BadgeCheck className="h-4 w-4 shrink-0 text-primary-600" aria-label="Verified seller" />
                    )}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary-600 group-hover:text-primary-700">
                  Visit shop
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            )}

            {/* Specifications */}
            <div className="bg-white rounded-lg p-6 border border-gray-200">
              <ProductSpecifications
                description={product.description}
                attributeValues={product.attributeValues}
              />
            </div>
          </div>
        </div>

        {/* More from this shop */}
        {otherProducts.length > 0 && (
          <section className="border-t border-gray-200 pt-10">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-xl font-medium tracking-tight text-gray-900 sm:text-2xl">
                More from {shop?.name || 'this shop'}
              </h2>
              <Link
                href={shopHref}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                View all products
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <ProductGrid
              products={otherProducts}
              shopId={product.shopId}
              shopToken={shopSlug}
              shopSlug={shopSlug}
            />
          </section>
        )}
      </div>
    </div>
  )
}
