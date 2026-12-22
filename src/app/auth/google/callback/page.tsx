'use client'

/**
 * Google OAuth Callback — Buyer Webapp
 *
 * The backend redirects here after completing the OAuth flow:
 *   GET /auth/google/callback?token=<jwt>  (state=buyer)
 *
 * We fetch the buyer profile with the token and call authStore.setSession()
 * — exactly the same as a successful email+password login. Then we navigate
 * the buyer to wherever they were heading (checkout, account, etc.).
 *
 * On error we redirect to /checkout/account with an error message.
 */

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { BuyerProfile, useAuthStore } from '@/stores/authStore'

function GoogleCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const setSession = useAuthStore((s) => s.setSession)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    const token = searchParams.get('token')
    const error = searchParams.get('error')
    // Where to send the buyer after sign-in; default to checkout delivery.
    // Only same-site paths are honoured, so a crafted link cannot bounce a
    // freshly signed-in buyer to another website.
    const requestedNext = searchParams.get('next')
    const next = requestedNext?.startsWith('/') && !requestedNext.startsWith('//') && !requestedNext.startsWith('/\\')
      ? requestedNext
      : '/checkout/delivery'

    if (error || !token) {
      router.replace(
        `/checkout/account?error=${encodeURIComponent(error ?? 'google_failed')}`,
      )
      return
    }

    // Fetch the buyer profile with the new token, then hydrate the store.
    apiClient
      .get<{ user: BuyerProfile }>('/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(({ data }) => {
        setSession(token, data.user)
        router.replace(next)
      })
      .catch(() => {
        setErrorMsg('Something went wrong signing you in. Please try again.')
      })
  }, [router, searchParams, setSession])

  if (errorMsg) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <p className="text-red-600 text-sm">{errorMsg}</p>
        <a href="/checkout/account" className="mt-4 inline-block text-sm text-primary-600 underline">
          Back to sign in
        </a>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
      <svg
        className="animate-spin h-8 w-8 text-primary-600"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-label="Loading"
      >
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
      </svg>
      <p className="text-sm text-gray-500">Signing you in with Google…</p>
    </div>
  )
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[40vh]">
          <svg
            className="animate-spin h-8 w-8 text-primary-600"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-label="Loading"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        </div>
      }
    >
      <GoogleCallbackContent />
    </Suspense>
  )
}
