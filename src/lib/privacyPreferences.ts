/**
 * Privacy preferences (the "Measurement" choice)
 *
 * The storefront uses no third-party analytics or advertising. The one
 * optional thing it does is link measurement: when someone opens a shop or
 * product link we can record the campaign tags in the link, the referring
 * site and the browser's user-agent so sellers can see which links bring
 * visitors (see src/lib/utmParams.ts).
 *
 * That measurement is OFF until the visitor allows it. Browsing on without
 * answering is not treated as consent. The choice is kept on this device
 * only, under `privacy-preferences`, and can be changed at any time from
 * "Privacy preferences" in the footer.
 */

export interface PrivacyPreferences {
  measurement: boolean
  /** ISO time the choice was made. */
  decidedAt: string
  /** Version of the Cookie Policy the choice was made under. */
  policyVersion: string
}

const STORAGE_KEY = 'privacy-preferences'
const CHANGE_EVENT = 'quza:privacy-preferences-changed'
const OPEN_EVENT = 'quza:privacy-preferences-open'

export function getPrivacyPreferences(): PrivacyPreferences | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PrivacyPreferences>
    if (typeof parsed.measurement !== 'boolean') return null
    return {
      measurement: parsed.measurement,
      decidedAt: String(parsed.decidedAt ?? ''),
      policyVersion: String(parsed.policyVersion ?? ''),
    }
  } catch {
    return null
  }
}

/** True only after the visitor has explicitly allowed measurement. */
export function isMeasurementAllowed(): boolean {
  return getPrivacyPreferences()?.measurement === true
}

export function savePrivacyPreferences(measurement: boolean, policyVersion: string) {
  if (typeof window === 'undefined') return
  const value: PrivacyPreferences = {
    measurement,
    decidedAt: new Date().toISOString(),
    policyVersion,
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    if (!measurement) {
      // Withdrawing the choice also removes what measurement kept in this tab.
      window.sessionStorage.removeItem('utm_params')
      window.sessionStorage.removeItem('utm_fallback_sent')
    }
  } catch {
    // Storage unavailable: the choice cannot be remembered, so measurement stays off.
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: value }))
}

export function onPrivacyPreferencesChange(listener: (value: PrivacyPreferences) => void) {
  const handler = (event: Event) => listener((event as CustomEvent<PrivacyPreferences>).detail)
  window.addEventListener(CHANGE_EVENT, handler)
  return () => window.removeEventListener(CHANGE_EVENT, handler)
}

/** Ask the preferences panel to open (used by the footer link). */
export function openPrivacyPreferences() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(OPEN_EVENT))
}

export function onOpenPrivacyPreferences(listener: () => void) {
  window.addEventListener(OPEN_EVENT, listener)
  return () => window.removeEventListener(OPEN_EVENT, listener)
}
