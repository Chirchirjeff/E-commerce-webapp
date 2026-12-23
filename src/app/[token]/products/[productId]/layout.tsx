import type { Metadata } from 'next'
import { productMetadata } from '@/lib/productMetadata'

// The product's name, price and photo for link previews in chat and social apps.
export async function generateMetadata({
  params,
}: {
  params: { token: string; productId: string }
}): Promise<Metadata> {
  return productMetadata(params.productId)
}

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return children
}
