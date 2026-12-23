import type { Metadata } from 'next'

/**
 * Link-preview metadata for a single product.
 *
 * When a product link is pasted into WhatsApp, Facebook, X and similar apps,
 * they fetch the page and read these tags to show the product's name, price
 * and photo. Runs on the server only (used from generateMetadata).
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

interface PreviewProduct {
  name?: string
  description?: string | null
  price?: number | string | null
  salePrice?: number | string | null
  thumbnailUrl?: string | null
  images?: unknown
  shop?: { name?: string; slug?: string } | null
}

async function fetchJson(path: string): Promise<PreviewProduct | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      // Previews may lag a price change by a few minutes; that keeps crawler
      // traffic off the API.
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    })
    if (!res.ok) return null
    return (await res.json()) as PreviewProduct
  } catch {
    // The API being slow or down must never break the page itself.
    return null
  }
}

function firstImage(product: PreviewProduct): string | undefined {
  if (product.thumbnailUrl) return product.thumbnailUrl
  if (Array.isArray(product.images)) {
    for (const img of product.images) {
      if (typeof img === 'string' && img.trim()) return img
      if (img && typeof img === 'object' && typeof (img as any).imageUrl === 'string') {
        return (img as any).imageUrl
      }
    }
  }
  return undefined
}

function priceLabel(product: PreviewProduct): string | null {
  const price = Number(product.salePrice ?? product.price)
  if (!Number.isFinite(price) || price <= 0) return null
  return `KES ${price.toLocaleString('en-KE')}`
}

function toMetadata(product: PreviewProduct | null): Metadata {
  if (!product?.name) return {}

  const shopName = product.shop?.name
  const price = priceLabel(product)
  const plainDescription = (product.description || '').replace(/\s+/g, ' ').trim()
  const description = [
    [price, shopName && `Sold by ${shopName}`].filter(Boolean).join(' · '),
    plainDescription.slice(0, 160),
  ]
    .filter(Boolean)
    .join(' — ')
  const image = firstImage(product)

  return {
    title: shopName ? `${product.name} — ${shopName}` : product.name,
    description: description || undefined,
    openGraph: {
      title: product.name,
      description: description || undefined,
      siteName: 'Quzaurban',
      type: 'website',
      locale: 'en_KE',
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title: product.name,
      description: description || undefined,
      ...(image ? { images: [image] } : {}),
    },
  }
}

/** Metadata for /{shop}/products/{productId} */
export async function productMetadata(productId: string): Promise<Metadata> {
  return toMetadata(await fetchJson(`/products/${encodeURIComponent(productId)}`))
}

/** Metadata for a seller's tracked link, /link/{token}. Does not count as a click. */
export async function productLinkMetadata(token: string): Promise<Metadata> {
  return toMetadata(await fetchJson(`/product-links/preview/${encodeURIComponent(token)}`))
}
