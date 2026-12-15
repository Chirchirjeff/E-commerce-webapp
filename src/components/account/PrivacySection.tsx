'use client'

import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { legalAPI, type MarketingPurpose } from '@/lib/api'
import { getLegalDocument } from '@/content/legal/documents'
import { openPrivacyPreferences } from '@/lib/privacyPreferences'

const CHANNELS: Array<{ purpose: MarketingPurpose; label: string }> = [
  { purpose: 'MARKETING_EMAIL', label: 'Email' },
  { purpose: 'MARKETING_SMS', label: 'SMS' },
  { purpose: 'MARKETING_WHATSAPP', label: 'WhatsApp' },
]

/**
 * Account section for the optional things a buyer controls: marketing
 * messages (every channel off until switched on) and device measurement,
 * plus a record of the terms they accepted and where to make data requests.
 */
export function PrivacySection() {
  const queryClient = useQueryClient()

  const consents = useQuery({
    queryKey: ['marketing-consents'],
    queryFn: async () => (await legalAPI.consents()).data,
    retry: false,
  })
  const accepted = useQuery({
    queryKey: ['legal-acceptances'],
    queryFn: async () => (await legalAPI.status('buyer')).data.acceptances,
    retry: false,
  })

  const update = useMutation({
    mutationFn: async (input: { purpose: MarketingPurpose; granted: boolean }) =>
      (await legalAPI.setConsent(input.purpose, input.granted)).data,
    onSuccess: (data) => queryClient.setQueryData(['marketing-consents'], data),
  })

  // Show each document once, at the most recent version accepted.
  const latestAccepted = (accepted.data ?? []).filter(
    (row, index, rows) => rows.findIndex((other) => other.documentKey === row.documentKey) === index,
  )

  return (
    <section id="privacy" aria-labelledby="privacy-heading" className="bg-white rounded-xl border border-gray-200 p-6 scroll-mt-24">
      <div className="mb-4">
        <h2 id="privacy-heading" className="text-xl font-semibold text-gray-900">Privacy &amp; communications</h2>
        <p className="text-sm text-gray-500">Choices about optional messages and your personal data.</p>
      </div>

      <h3 className="text-sm font-semibold text-gray-900">Marketing messages</h3>
      <p className="mt-1 text-sm text-gray-600">
        Offers and news from Quzaurban. These are off unless you switch them on, and you can switch them off at any
        time. Messages about your orders, payments and account are sent regardless. See our{' '}
        <Link href="/legal/marketing-consent-policy" className="underline underline-offset-2">Marketing Communications and Consent Policy</Link>.
      </p>
      {consents.isError ? (
        <p className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
          Your marketing choices could not be loaded. Nothing is switched on. Please try again later.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-gray-100">
          {CHANNELS.map(({ purpose, label }) => {
            const granted = consents.data?.consents.find((consent) => consent.purpose === purpose)?.granted ?? false
            return (
              <li key={purpose} className="flex items-center justify-between py-3">
                <label htmlFor={`consent-${purpose}`} className="text-sm text-gray-800">{label}</label>
                <input
                  id={`consent-${purpose}`}
                  type="checkbox"
                  role="switch"
                  aria-checked={granted}
                  checked={granted}
                  disabled={consents.isLoading || update.isPending}
                  onChange={(event) => update.mutate({ purpose, granted: event.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-primary-600"
                />
              </li>
            )
          })}
        </ul>
      )}
      {update.isError && <p role="alert" className="mt-2 text-sm text-red-600">We could not save that choice. Please try again.</p>}

      <h3 className="mt-6 text-sm font-semibold text-gray-900">On this device</h3>
      <p className="mt-1 text-sm text-gray-600">
        Choose whether we may measure which shop links you open.{' '}
        <button type="button" onClick={openPrivacyPreferences} className="text-primary-600 underline underline-offset-2 hover:text-primary-700">
          Open privacy preferences
        </button>
      </p>

      <h3 className="mt-6 text-sm font-semibold text-gray-900">Your personal data</h3>
      <p className="mt-1 text-sm text-gray-600">
        You can ask for a copy of your data, have it corrected, or ask us to close your account and delete your
        data. Our{' '}
        <Link href="/legal/data-subject-rights-policy" className="underline underline-offset-2">Data Subject Rights and Requests Policy</Link>{' '}
        explains how, and our <Link href="/legal/privacy-policy" className="underline underline-offset-2">Privacy Policy</Link> explains what we hold.
      </p>

      {latestAccepted.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-semibold text-gray-900">Terms you have accepted</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-gray-600">
            {latestAccepted.map((row) => (
              <li key={row.id}>
                <Link href={`/legal/${row.documentKey}`} className="underline underline-offset-2">
                  {getLegalDocument(row.documentKey)?.title ?? row.documentKey}
                </Link>{' '}
                (version {row.version}) on {new Date(row.acceptedAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' })}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
