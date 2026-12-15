/**
 * UTM parameter capture utility
 *
 * Flow:
 *  1. On any page load, call captureUtmParams(searchParams, shopId).
 *  2. If utm_source is present in the URL the params are written to
 *     sessionStorage under 'utm_params' and fired to the backend once.
 *  3. When the buyer reaches checkout, call getStoredUtmParams() to read
 *     back the params (ready to attach to the order payload if needed).
 *
 * Data is stored in sessionStorage — it lives only for the browser tab
 * lifetime and is never written to localStorage.
 */

import { isMeasurementAllowed } from '@/lib/privacyPreferences'

export interface UtmParams {
  utm_source: string
  utm_medium?: string
  utm_campaign?: string
  utm_term?: string
  utm_content?: string
}

const STORAGE_KEY = 'utm_params'
const FALLBACK_STORAGE_KEY = 'utm_fallback_sent'

/**
 * Referrer → UTM source mapping. Used as a fallback when a visitor arrives
 * with NO utm params in the URL (e.g. someone pasted a bare link in WhatsApp
 * or Instagram). Social in-app browsers often strip document.referrer, so this
 * catches only part of the traffic — the primary mechanism is tagging share
 * links with utm params at share time (see ProductShareButton).
 */
const REFERRER_MAP: Record<string, string> = {
  'whatsapp.com': 'whatsapp',
  'instagram.com': 'instagram',
  'facebook.com': 'facebook',
  'm.facebook.com': 'facebook',
  'l.facebook.com': 'facebook',
  'tiktok.com': 'tiktok',
  'twitter.com': 'twitter',
  'x.com': 'twitter',
  't.co': 'twitter',
  'linkedin.com': 'linkedin',
  'snapchat.com': 'snapchat',
  'youtube.com': 'youtube',
  'youtu.be': 'youtube',
  'pinterest.com': 'pinterest',
  'reddit.com': 'reddit',
  'google.com': 'google',
  'google.co.ke': 'google',
  'bing.com': 'bing',
  'duckduckgo.com': 'duckduckgo',
  'mail.google.com': 'email',
  'outlook.live.com': 'email',
}

/** Derive { utm_source, utm_medium } from document.referrer, if recognized. */
export function deriveUtmFromReferrer(referrer?: string | null): Partial<UtmParams> | null {
  if (!referrer) return null
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, '').toLowerCase()
    const source = REFERRER_MAP[host]
    if (!source) return null
    const medium = source === 'email' ? 'email' : source === 'google' || source === 'bing' || source === 'duckduckgo' ? 'organic' : 'referral'
    return { utm_source: source, utm_medium: medium }
  } catch {
    return null
  }
}

/** Read the five utm_* values from a URLSearchParams instance. */
export function extractUtmParams(searchParams: URLSearchParams): UtmParams | null {
  const source = searchParams.get('utm_source')
  if (!source) return null
  return {
    utm_source: source,
    utm_medium: searchParams.get('utm_medium') ?? undefined,
    utm_campaign: searchParams.get('utm_campaign') ?? undefined,
    utm_term: searchParams.get('utm_term') ?? undefined,
    utm_content: searchParams.get('utm_content') ?? undefined,
  }
}

/** Persist params to sessionStorage so they survive client-side navigation. */
function storeUtmParams(params: UtmParams) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(params))
  } catch {
    // sessionStorage unavailable (e.g. private-mode restrictions) — no-op
  }
}

/** Return the most recently captured UTM params, or null if none recorded. */
export function getStoredUtmParams(): UtmParams | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as UtmParams) : null
  } catch {
    return null
  }
}

/**
 * Main entry-point called from page components.
 *
 * - Extracts utm_* from the provided search-params string.
 * - Saves them to sessionStorage.
 * - Fires a fire-and-forget POST to the backend visit endpoint.
 *
 * When `fallbackSource` is true and the URL carries no utm_source, the source
 * is derived from document.referrer (e.g. a WhatsApp webview) so the visit is
 * still attributed. Referrer-derived visits are only sent once per tab to
 * avoid duplicates.
 *
 * Safe to call on every render; the POST is only sent when a source is
 * available AND the params differ from what is already stored (prevents
 * duplicate rows on React re-renders / Strict Mode double-invocations).
 */
export function captureUtmParams(
  searchParamsString: string,
  options?: { shopId?: string; referer?: string; fallbackSource?: boolean },
) {
  if (typeof window === 'undefined') return // SSR guard
  // Measurement is optional and off until the visitor allows it.
  if (!isMeasurementAllowed()) return

  let params = extractUtmParams(new URLSearchParams(searchParamsString))

  if (!params && options?.fallbackSource) {
    // No utm params in the URL — try to attribute via the referrer.
    const derived = deriveUtmFromReferrer(options?.referer ?? document.referrer)
    if (derived?.utm_source) {
      const raw = sessionStorage.getItem(FALLBACK_STORAGE_KEY)
      if (raw) return // already sent a referrer-derived visit this tab
      try {
        sessionStorage.setItem(FALLBACK_STORAGE_KEY, derived.utm_source)
      } catch {
        // ignore
      }
      params = {
        utm_source: derived.utm_source,
        utm_medium: derived.utm_medium,
      }
    }
  }

  if (!params) return

  // Avoid duplicate POSTs: skip if the same params are already stored
  const existing = getStoredUtmParams()
  if (
    existing &&
    existing.utm_source === params.utm_source &&
    existing.utm_medium === params.utm_medium &&
    existing.utm_campaign === params.utm_campaign
  ) {
    return
  }

  storeUtmParams(params)

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
  const body = {
    ...params,
    shopId: options?.shopId,
    referer: (options?.referer ?? document.referrer) || undefined,
    userAgent: navigator.userAgent,
  }

  // Fire-and-forget — we never block the page render on this call
  fetch(`${apiUrl}/analytics/utm/visit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    // keepalive lets the request complete even if the page navigates away
    keepalive: true,
  }).catch(() => {
    // Silently swallow network errors — UTM tracking must never break UX
  })
}

/**
 * Append UTM params to a link before sharing it, so the destination visit is
 * attributable. Without this, links shared to WhatsApp/Instagram carry no
 * utm_source and the visit is never recorded.
 *
 * Example: buildShareUrl('https://quza.shop/link/abc', 'whatsapp')
 *   → https://quza.shop/link/abc?utm_source=whatsapp&utm_medium=social&utm_content=share
 */
export function buildShareUrl(
  baseUrl: string,
  platform: string,
  campaign = 'seller_share',
): string {
  const params = new URLSearchParams({
    utm_source: platform,
    utm_medium: 'social',
    utm_campaign: campaign,
    utm_content: 'share',
  })
  // Preserve any existing query string on the base URL (e.g. a token).
  const joiner = baseUrl.includes('?') ? '&' : '?'
  return `${baseUrl}${joiner}${params.toString()}`
}
