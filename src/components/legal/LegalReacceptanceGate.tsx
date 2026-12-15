'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import Button from '@/components/ui/Button'
import { LegalAcceptanceCheckbox } from '@/components/legal/LegalAcceptanceCheckbox'
import { legalAPI } from '@/lib/api'
import { buildLegalAcceptance } from '@/lib/legal'
import { useAuthStore } from '@/stores/authStore'
import { useCheckoutStore } from '@/stores/checkoutStore'

/**
 * Asks a signed-in buyer to accept the current terms when the server has no
 * record of them doing so: accounts created with Google (which skips the
 * registration form), accounts older than the terms, and any account after a
 * material change bumps a document's version.
 *
 * If the legal endpoints are unreachable the gate stays closed; it never
 * blocks the storefront on its own failure.
 */
export function LegalReacceptanceGate() {
  const token = useAuthStore((state) => state.token)
  const signOut = useAuthStore((state) => state.signOut)
  const queryClient = useQueryClient()
  // The documents themselves must stay readable while the prompt is pending.
  const readingDocuments = usePathname()?.startsWith('/legal') ?? false
  const [checked, setChecked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { data } = useQuery({
    queryKey: ['legal-status', token],
    queryFn: async () => (await legalAPI.status('buyer')).data,
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  })

  if (!token || readingDocuments || !data?.pending?.length) return null

  const accept = async () => {
    if (!checked) { setError('Please tick the box to continue.'); return }
    setSaving(true); setError(null)
    try {
      const response = await legalAPI.accept(buildLegalAcceptance('REACCEPTANCE'), 'buyer')
      queryClient.setQueryData(['legal-status', token], response.data)
    } catch {
      setError('We could not save that. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const leave = () => {
    signOut()
    useCheckoutStore.getState().clearBuyerDetails()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="legal-gate-title">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900">
        <h2 id="legal-gate-title" className="text-lg font-semibold text-gray-900 dark:text-white">Please review our terms</h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
          To keep using your Quzaurban account, please read and accept the current terms.
        </p>
        <LegalAcceptanceCheckbox id="legal-gate-acceptance" className="mt-4" checked={checked} onChange={(value) => { setChecked(value); setError(null) }} error={error} />
        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          <Button className="w-full sm:w-auto" onClick={accept} disabled={saving}>{saving ? 'Saving…' : 'Accept and continue'}</Button>
          <Button variant="secondary" className="w-full sm:w-auto" onClick={leave} disabled={saving}>Sign out</Button>
        </div>
      </div>
    </div>
  )
}
