'use client'

import { openPrivacyPreferences } from '@/lib/privacyPreferences'

/** Footer control that reopens the privacy preferences panel. */
export function PrivacyPreferencesLink({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openPrivacyPreferences} className={className}>
      Privacy preferences
    </button>
  )
}
