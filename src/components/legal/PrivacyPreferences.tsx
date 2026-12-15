'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import Button from '@/components/ui/Button'
import { getLegalDocument } from '@/content/legal/documents'
import {
  getPrivacyPreferences,
  onOpenPrivacyPreferences,
  savePrivacyPreferences,
} from '@/lib/privacyPreferences'

/**
 * First-visit notice and preferences panel.
 *
 * It controls exactly one thing, because the site does exactly one optional
 * thing: link measurement. "Not now" and "Allow" are offered side by side,
 * nothing is recorded until one of them is chosen, and the panel can be
 * reopened from the footer to change the answer.
 */
export function PrivacyPreferences() {
  const [open, setOpen] = useState(false)
  const [details, setDetails] = useState(false)
  const [measurement, setMeasurement] = useState(false)
  const policyVersion = getLegalDocument('cookie-policy')?.version ?? ''

  useEffect(() => {
    const saved = getPrivacyPreferences()
    if (saved) setMeasurement(saved.measurement)
    else setOpen(true)
    return onOpenPrivacyPreferences(() => {
      setMeasurement(getPrivacyPreferences()?.measurement ?? false)
      setDetails(true)
      setOpen(true)
    })
  }, [])

  if (!open) return null

  const decide = (allow: boolean) => {
    savePrivacyPreferences(allow, policyVersion)
    setMeasurement(allow)
    setOpen(false)
    setDetails(false)
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="privacy-preferences-title"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.08)] dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
        <h2 id="privacy-preferences-title" className="text-base font-semibold text-gray-900 dark:text-white">Privacy preferences</h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">
          Quzaurban keeps a few things on your device so that sign-in, your cart and checkout work. We use no
          advertising or third-party tracking. With your permission, we also measure which shop links bring
          visitors. Read more in our{' '}
          <Link href="/legal/cookie-policy" className="underline underline-offset-2">Cookie Policy</Link>.
        </p>

        {details && (
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 p-3 dark:border-slate-700">
              <span>
                <span className="block font-medium text-gray-900 dark:text-white">Strictly necessary</span>
                <span className="text-gray-600 dark:text-slate-400">Sign-in session, cart, checkout in progress and security. The site cannot work without these.</span>
              </span>
              <span className="shrink-0 text-xs font-medium text-gray-500 dark:text-slate-400">Always on</span>
            </li>
            <li className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 p-3 dark:border-slate-700">
              <span>
                <span className="block font-medium text-gray-900 dark:text-white">Preferences</span>
                <span className="text-gray-600 dark:text-slate-400">Remembers choices you make, such as light or dark theme and the last shop you visited.</span>
              </span>
              <span className="shrink-0 text-xs font-medium text-gray-500 dark:text-slate-400">Always on</span>
            </li>
            <li className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 p-3 dark:border-slate-700">
              <label htmlFor="privacy-measurement" className="cursor-pointer">
                <span className="block font-medium text-gray-900 dark:text-white">Measurement</span>
                <span className="text-gray-600 dark:text-slate-400">
                  Records the campaign tags in the link you opened, the site you came from and your browser type,
                  so sellers can see which links work. Not used for advertising. Off unless you allow it.
                </span>
              </label>
              <input
                id="privacy-measurement"
                type="checkbox"
                checked={measurement}
                onChange={(event) => setMeasurement(event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-primary-600"
              />
            </li>
          </ul>
        )}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          {details ? (
            <Button variant="primary" size="sm" className="sm:min-w-[9rem]" onClick={() => decide(measurement)}>Save my choices</Button>
          ) : (
            <>
              <Button variant="secondary" size="sm" className="sm:min-w-[9rem]" onClick={() => decide(false)}>Reject measurement</Button>
              <Button variant="secondary" size="sm" className="sm:min-w-[9rem]" onClick={() => decide(true)}>Allow measurement</Button>
              <button type="button" onClick={() => setDetails(true)} className="px-2 py-1.5 text-sm font-medium text-gray-700 underline underline-offset-4 dark:text-slate-300">
                Choose
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
