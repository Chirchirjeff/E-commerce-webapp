import Image from 'next/image'
import { cloudinaryUrl } from '@/lib/cloudinary'

/**
 * Width ÷ height of a shop cover. Sellers crop their cover to this shape when
 * they upload it (seller dashboard), and the banner uses the same shape on
 * every screen, so buyers see exactly what the seller framed.
 */
export const SHOP_COVER_ASPECT = 3

/**
 * Cloudinary only: a 3:1 copy, capped at the size covers are saved at (never enlarged). Covers
 * uploaded through the cropper already have this shape, so this only resizes
 * them. Older covers of another shape are cropped around their most
 * prominent part (g_auto) instead of blindly around the centre.
 */
const COVER_TRANSFORMATION = 'c_lfill,g_auto,ar_3:1,w_1800,q_auto,f_auto'

interface ShopCoverProps {
  src: string
  alt: string
  /** Load eagerly (above-the-fold banners). */
  priority?: boolean
  /** `sizes` for the image. */
  sizes?: string
}

/**
 * Shop cover photo. Fills its box edge to edge; must be placed inside a
 * `relative overflow-hidden` box with the 3:1 cover shape.
 */
export function ShopCover({ src, alt, priority = false, sizes = '100vw' }: ShopCoverProps) {
  return (
    <Image
      src={cloudinaryUrl(src, COVER_TRANSFORMATION)}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover object-center"
    />
  )
}
