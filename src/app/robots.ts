import type { MetadataRoute } from 'next'

const SITE = (process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'https://www.quzaurban.com').replace(/\/+$/, '')

/** Shop and product pages may be indexed; private and transactional pages may not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/checkout/', '/cart', '/account', '/order/', '/track', '/auth/', '/reset-password'],
      },
    ],
    host: SITE,
  }
}
