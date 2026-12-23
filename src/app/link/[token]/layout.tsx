import type { Metadata } from 'next'
import { productLinkMetadata } from '@/lib/productMetadata'

// A seller's shared product link shows the product's name, price and photo
// when pasted into chat and social apps. Building the preview is not a click.
export async function generateMetadata({
  params,
}: {
  params: { token: string }
}): Promise<Metadata> {
  return {
    ...(await productLinkMetadata(params.token)),
    // The link itself only redirects; search engines should index the product page.
    robots: { index: false, follow: true },
  }
}

export default function ProductLinkLayout({ children }: { children: React.ReactNode }) {
  return children
}
