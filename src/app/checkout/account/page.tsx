'use client'

import { FormEvent, Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import { CheckoutProgress } from '@/components/checkout/CheckoutProgress'
import { PasswordInput } from '@/components/account/PasswordInput'
import { authAPI } from '@/lib/api'
import { LegalAcceptanceCheckbox } from '@/components/legal/LegalAcceptanceCheckbox'
import { buildLegalAcceptance } from '@/lib/legal'
import { BuyerProfile, useAuthStore } from '@/stores/authStore'
import { AuthCardSkeleton } from '@/components/skeletons/PageSkeletons'

type Mode = 'login' | 'register' | 'verify'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'

function CheckoutAccountPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { token, setSession } = useAuthStore()
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [purpose, setPurpose] = useState<'LOGIN' | 'VERIFY_EMAIL'>('LOGIN')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  /** Server-side lockout countdown in seconds (UX only; enforcement is server-side). */
  const [lockoutSeconds, setLockoutSeconds] = useState(0)

  const requestedNext = searchParams.get('next')
  const nextPath = requestedNext?.startsWith('/') && !requestedNext.startsWith('//')
    ? requestedNext
    : '/checkout/delivery'

  useEffect(() => { if (token) router.replace(nextPath) }, [token, nextPath, router])

  // Countdown timer for account lockout (UX only; enforcement is server-side)
  useEffect(() => {
    if (lockoutSeconds <= 0) return
    const id = setInterval(() => {
      setLockoutSeconds((s) => {
        if (s <= 1) { clearInterval(id); setError(''); return 0 }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [lockoutSeconds])

  const isLocked = lockoutSeconds > 0

  const resetHref = `/reset-password?email=${encodeURIComponent(email.trim())}&next=${encodeURIComponent(nextPath)}`

  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [termsError, setTermsError] = useState<string | null>(null)
  const message = (err: any) => err?.response?.data?.message || 'Something went wrong. Please try again.'
  const getProfile = async (accessToken: string) => {
    const profile = (await authAPI.getMe(accessToken)).data.user as BuyerProfile
    setSession(accessToken, profile)
    router.replace(nextPath)
  }

  const submitCredentials = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setLoading(true)
    try {
      if (mode === 'register') {
        if (!acceptedTerms) { setTermsError('Please tick the box to accept the terms.'); setLoading(false); return }
        await authAPI.registerBuyer({ name, email, password, phone, legal: buildLegalAcceptance('REGISTRATION') })
        setPurpose('VERIFY_EMAIL')
      } else {
        const response = await authAPI.beginBuyerLogin({ email, password })
        setPurpose(response.data.purpose)
      }
      setCode(''); attemptedCode.current = null
      setMode('verify')
    } catch (err) {
      const data = (err as any)?.response?.data
      if (typeof data?.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0) {
        setLockoutSeconds(data.retryAfterSeconds)
      } else if ((err as any)?.response?.status === 429) {
        const h = Number((err as any)?.response?.headers?.['retry-after'])
        setLockoutSeconds(h > 0 ? h : 60)
      }
      const msg = message(err)
      // Email already registered — switch to login mode automatically so the
      // buyer doesn't have to find and click the toggle themselves.
      if (mode === 'register' && msg.toLowerCase().includes('already exists')) {
        setMode('login')
        setError('This email is already registered. Enter your password to sign in.')
      } else {
        setError(msg)
      }
    } finally { setLoading(false) }
  }

  const CODE_LENGTH = 6
  const codeInputRef = useRef<HTMLInputElement>(null)
  // The last code sent for verification — stops the same wrong code being
  // auto-submitted again, and stops a double submit while one is in flight.
  const attemptedCode = useRef<string | null>(null)

  const verifyCode = async (value: string) => {
    if (value.length !== CODE_LENGTH || attemptedCode.current === value) return
    attemptedCode.current = value
    setError(''); setLoading(true)
    try {
      const { data } = await authAPI.verifyBuyerCode({ email, code: value, purpose })
      await getProfile(data.access_token)
    } catch (err) {
      setError(message(err))
      // Clear the wrong code so the buyer can type the right one straight away.
      setCode('')
      attemptedCode.current = null
      requestAnimationFrame(() => codeInputRef.current?.focus())
    } finally { setLoading(false) }
  }

  const handleCodeChange = (raw: string) => {
    // Digits only; also handles pasting a code with spaces or dashes.
    const value = raw.replace(/\D/g, '').slice(0, CODE_LENGTH)
    setCode(value)
    if (error) setError('')
    // Verify automatically as soon as the last digit is entered (or pasted).
    if (value.length === CODE_LENGTH) void verifyCode(value)
  }

  const submitCode = (event: FormEvent) => {
    event.preventDefault()
    attemptedCode.current = null // an explicit click always retries
    void verifyCode(code)
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <CheckoutProgress current="account" />
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-6 shadow-sm">
        {/* Logo */}
        <div className="flex justify-center mb-5">
          <Image
            src="/brand/QU_logo_light_mode.svg"
            alt="Quzaurban"
            width={110}
            height={40}
            className="block dark:hidden h-10 w-auto"
            priority
          />
          <Image
            src="/brand/QU_logo_dark_mode.svg"
            alt="Quzaurban"
            width={110}
            height={40}
            className="hidden dark:block h-10 w-auto"
            priority
          />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{mode === 'verify' ? 'Check your email' : nextPath === '/checkout/delivery' ? 'Continue to checkout' : nextPath.startsWith('/track') || nextPath.startsWith('/order') ? 'Sign in to track your order' : 'Sign in to your account'}</h1>
        <p className="text-sm text-gray-600 dark:text-slate-400 mt-2 mb-6">{mode === 'verify' ? `We sent a six-digit code to ${email}.` : 'Sign in with your verified buyer account.'}</p>
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"><p>{error}</p>{mode === 'register' && error.toLowerCase().includes('already exists') && <Link href={resetHref} className="mt-2 inline-block font-medium underline">Reset this account&apos;s password</Link>}</div>}
        {mode === 'verify' ? (
          <form onSubmit={submitCode} className="space-y-4">
            <input ref={codeInputRef} autoFocus inputMode="numeric" autoComplete="one-time-code" aria-label="Verification code" maxLength={CODE_LENGTH} value={code} onChange={(e) => handleCodeChange(e.target.value)} disabled={loading} className="w-full rounded-lg border border-gray-300 px-4 py-3 text-center font-mono text-2xl tracking-[0.45em] disabled:bg-gray-50" required />
            <p className="text-center text-xs text-gray-500">We&apos;ll verify automatically once all {CODE_LENGTH} digits are in.</p>
            <Button type="submit" className="w-full" disabled={loading || code.length !== CODE_LENGTH}>{loading ? 'Verifying…' : 'Verify and continue'}</Button>
            <button type="button" onClick={() => { setMode('login'); setCode(''); setError(''); attemptedCode.current = null }} className="w-full text-sm text-primary-600">Use a different account</button>
          </form>
        ) : (
          <form onSubmit={submitCredentials} className="space-y-4">
            {mode === 'register' && <>
              <div><label htmlFor="account-name" className="mb-1 block text-sm font-medium text-gray-700">Full name</label><input id="account-name" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-3" required /></div>
              <div><label htmlFor="account-phone" className="mb-1 block text-sm font-medium text-gray-700">M-Pesa phone number</label><input id="account-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-3" required /></div>
            </>}
            <div><label htmlFor="account-email" className="mb-1 block text-sm font-medium text-gray-700">Email address</label><input id="account-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-3" required /></div>
            <div>
            <label htmlFor="account-password" className="mb-1 block text-sm font-medium text-gray-700">Password (at least 8 characters)</label>
            <PasswordInput
              id="account-password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
              className="py-3" required
            />
            </div>
            {mode === 'register' && (
              <LegalAcceptanceCheckbox id="account-terms" checked={acceptedTerms} onChange={(value) => { setAcceptedTerms(value); setTermsError(null) }} error={termsError} />
            )}
            <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</Button>
            <div className="relative my-1">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-gray-200" /></div>
              <div className="relative flex justify-center text-xs"><span className="bg-white px-2 text-gray-400 uppercase tracking-wide">or</span></div>
            </div>
            <button
              type="button"
              onClick={() => { window.location.href = `${API_URL}/auth/google?app=buyer` }}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Continue with Google
            </button>
            <p className="text-center text-xs text-gray-500">
              If you are new, you will be asked to accept our{' '}
              <Link href="/legal/general-terms" target="_blank" className="underline underline-offset-2">Terms</Link> after signing in with Google. See our{' '}
              <Link href="/legal/privacy-policy" target="_blank" className="underline underline-offset-2">Privacy Policy</Link>.
            </p>
            <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }} className="w-full text-sm text-primary-600">{mode === 'login' ? 'New to Quzaurban? Create an account' : 'Already have an account? Sign in'}</button>
            {mode === 'login' && <Link href={resetHref} className="block w-full text-center text-sm text-primary-600">Forgot password?</Link>}
          </form>
        )}
      </div>
      <Link href={nextPath === '/checkout/delivery' ? '/cart' : '/track'} className="mt-5 block text-center text-sm text-gray-500">{nextPath === '/checkout/delivery' ? 'Back to cart' : 'Back to order tracking'}</Link>
    </div>
  )
}

export default function CheckoutAccountPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <CheckoutAccountPageContent />
    </Suspense>
  )
}
