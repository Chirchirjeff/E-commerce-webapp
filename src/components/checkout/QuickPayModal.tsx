'use client'

/**
 * QuickPayModal
 *
 * Single-step M-Pesa checkout sheet.
 *
 * Fields collected from every buyer (no multi-step, no account required):
 *   1. Pickup / delivery location  — dropdown (Nairobi CBD · Kasarani · Rongai)
 *   2. Full name                   — used to verify identity when picking up
 *   3. M-Pesa / contact phone      — STK push target + contact number
 *   4. Email for receipt           — optional; always shown (guests + auth)
 *
 * - source 'buyNow': express single-item purchase. Cart is untouched.
 * - source 'cart':   cart items are cleared by /checkout/processing on success.
 *
 * After the STK push is sent the order snapshot is saved to checkoutStore
 * and the buyer is navigated to /checkout/processing.
 */

import { FormEvent, useEffect, useId, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { BadgeCheck, ChevronDown, Lock, MapPin, Minus, Plus, X } from 'lucide-react'
import { Product } from '@/types'
import { CheckoutSource, useCheckoutStore } from '@/stores/checkoutStore'
import { useAuthStore } from '@/stores/authStore'
import { mpesaAPI } from '@/lib/api'
import { LegalAcceptanceCheckbox } from '@/components/legal/LegalAcceptanceCheckbox'
import { buildLegalAcceptance } from '@/lib/legal'
import { effectivePrice, formatPrice, validateKenyanPhone } from '@/lib/utils'
import { StarRating, formatReviewCount } from '@/components/ui/StarRating'

// ── Pickup locations ──────────────────────────────────────────────────────────

export interface PickupLocation {
  id: string
  label: string
  /** Used as deliveryAddress in the order */
  address: string
  /** Used as deliveryCity + deliveryState */
  city: string
  zip: string
  /** Delivery fee in KES — charged on top of the item total. */
  fee: number
}

// Display copy of the server's list (E-commerce-backend
// src/delivery/pickup-stations.ts, served at GET /delivery/pickup-stations).
// The server is authoritative: it charges its own fee for the station id and
// refuses the payment with the correct total if these values have drifted.
export const PICKUP_LOCATIONS: PickupLocation[] = [
  {
    id: 'nairobi-cbd',
    label: 'Nairobi CBD',
    address: 'Nairobi CBD Pickup Point',
    city: 'Nairobi',
    zip: '00100',
    fee: 5,
  },
  {
    id: 'kasarani',
    label: 'Kasarani',
    address: 'Kasarani Pickup Point',
    city: 'Kasarani, Nairobi',
    zip: '00300',
    fee: 3,
  },
  {
    id: 'rongai',
    label: 'Rongai',
    address: 'Rongai Pickup Point',
    city: 'Rongai, Kajiado',
    zip: '00511',
    fee: 7,
  },
]

// ── Types ─────────────────────────────────────────────────────────────────────

export interface QuickPayLineItem {
  product: Product
  quantity: number
  /** Unit price charged (sale price when lower than list price). */
  price: number
}

export interface QuickPayOrder {
  shopId: string
  shopName?: string
  /** Shop link token — lets the confirmation page send the buyer back to the shop. */
  shopToken?: string
  /** shop.verificationStatus === 'ACTIVE' */
  shopVerified?: boolean
  items: QuickPayLineItem[]
}

export interface QuickPayModalProps {
  isOpen: boolean
  onClose: () => void
  order: QuickPayOrder
  source: CheckoutSource
  /**
   * Where the "Sign in for faster checkout" link should return to.
   * Defaults to the current URL.
   */
  signInReturnPath?: string
}

/** Builds a single-item Buy Now order for a product. */
export function buildBuyNowOrder(
  product: Product,
  quantity: number,
  shop?: { name?: string; token?: string; verified?: boolean }
): QuickPayOrder {
  return {
    shopId: product.shopId,
    shopName: shop?.name,
    shopToken: shop?.token,
    shopVerified: shop?.verified,
    items: [{ product, quantity, price: effectivePrice(product) }],
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const LOW_STOCK_THRESHOLD = 5

function stockOf(product: Product): number {
  return typeof product.stockQuantity === 'number' ? Math.max(0, product.stockQuantity) : Infinity
}

function Spinner({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      className="animate-spin" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}

const inputBase =
  'w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500'
const inputOk  = 'border-gray-300 dark:border-slate-600'
const inputErr = 'border-red-500'
const labelCls = 'mb-1 block text-xs font-medium text-gray-700 dark:text-slate-300'

type FieldErrors = Partial<Record<'location' | 'name' | 'mpesa' | 'email', string>>

// ── Component ─────────────────────────────────────────────────────────────────

export function QuickPayModal({ isOpen, onClose, order, source }: QuickPayModalProps) {
  const router  = useRouter()
  const titleId = useId()
  const fieldId = useId()

  const setCheckoutRequestId = useCheckoutStore((s) => s.setCheckoutRequestId)
  const setOrderNumber       = useCheckoutStore((s) => s.setOrderNumber)
  const setMpesaPhone        = useCheckoutStore((s) => s.setMpesaPhone)
  const setShopToken         = useCheckoutStore((s) => s.setShopToken)
  const setDelivery          = useCheckoutStore((s) => s.setDelivery)
  const setPendingPayment    = useCheckoutStore((s) => s.setPendingPayment)
  const savedDelivery        = useCheckoutStore((s) => s.delivery)
  const savedDeliveryBuyerId = useCheckoutStore((s) => s.deliveryBuyerId)
  const savedMpesaPhone      = useCheckoutStore((s) => s.mpesaPhone)

  const user            = useAuthStore((s) => s.user)
  const isAuthenticated = !!user

  const defaultAddress = useMemo(
    () => user?.addresses?.find((a) => a.isDefault) ?? user?.addresses?.[0] ?? null,
    [user]
  )

  const isBuyNow = source === 'buyNow'

  // ── Form state ──────────────────────────────────────────────────────────────
  // No default: the user must actively choose a pickup station.
  const [locationId, setLocationId] = useState<string>('')
  const [name, setName]             = useState('')
  const [email, setEmail]           = useState('')
  const [mpesaPhone, setMpesaPhoneState] = useState('')
  const [buyNowQty, setBuyNowQty]   = useState(1)
  const [errors, setErrors]         = useState<FieldErrors>({})
  const [loading, setLoading]       = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [termsError, setTermsError] = useState<string | null>(null)
  const [error, setError]           = useState('')

  const sheetRef    = useRef<HTMLDivElement>(null)
  const onCloseRef  = useRef(onClose)
  onCloseRef.current = onClose
  const loadingRef  = useRef(loading)
  loadingRef.current = loading

  // Lock body scroll while open
  useEffect(() => {
    if (!isOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [isOpen])

  // Escape closes (unless a payment is in flight)
  useEffect(() => {
    if (!isOpen) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loadingRef.current) {
        e.stopPropagation()
        onCloseRef.current()
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      previouslyFocused?.focus?.()
    }
  }, [isOpen])

  // Reset and pre-fill each time the sheet opens
  const initialQty = order.items[0]
    ? Math.max(1, Math.min(order.items[0].quantity, stockOf(order.items[0].product)))
    : 1

  useEffect(() => {
    if (!isOpen) return
    setErrors({})
    setError('')
    setLoading(false)
    setBuyNowQty(initialQty)

    // Restore saved details from previous attempt (same buyer / same guest session)
    const saved = savedDelivery && savedDeliveryBuyerId === (user?.id ?? null) ? savedDelivery : null

    // Try to restore the previously chosen location; leave empty if no match.
    if (saved?.deliveryCity) {
      const match = PICKUP_LOCATIONS.find(
        (l) => l.city === saved.deliveryCity || l.id === saved.deliveryCity
      )
      setLocationId(match?.id ?? '')
    } else {
      setLocationId('')
    }

    const profilePhone = user?.phone || defaultAddress?.phone || ''
    setName(user?.name || defaultAddress?.recipientName || saved?.customerName || '')
    setEmail(saved?.customerEmail || (isAuthenticated ? user?.email || '' : ''))
    setMpesaPhoneState((saved && savedMpesaPhone) || profilePhone || saved?.customerPhone || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  // Move focus into the sheet when it opens
  useEffect(() => {
    if (!isOpen) return
    const id = requestAnimationFrame(() => {
      const target = sheetRef.current?.querySelector<HTMLElement>('[data-autofocus]')
      ;(target ?? sheetRef.current)?.focus()
    })
    return () => cancelAnimationFrame(id)
  }, [isOpen])

  if (!isOpen) return null

  // ── Derived order ───────────────────────────────────────────────────────────
  const items: QuickPayLineItem[] = isBuyNow && order.items[0]
    ? [{ ...order.items[0], quantity: buyNowQty }]
    : order.items
  const singleProduct = items.length === 1 ? items[0].product : null
  const buyNowMax  = order.items[0] ? stockOf(order.items[0].product) : 1
  const overStock  = items.find((item) => item.quantity > stockOf(item.product))

  const selectedLocation = PICKUP_LOCATIONS.find((l) => l.id === locationId) ?? null
  const deliveryFee      = selectedLocation?.fee ?? 0
  const itemsTotal       = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const total            = itemsTotal + deliveryFee
  const cleanMpesa       = mpesaPhone.replace(/\s+/g, '')

  // ── Validation ──────────────────────────────────────────────────────────────
  const validate = (): FieldErrors => {
    const next: FieldErrors = {}
    if (!locationId) next.location = 'Please choose your desired pickup station'
    if (!name.trim()) next.name = 'Enter your full name'
    const phoneErr = validateKenyanPhone(mpesaPhone)
    if (phoneErr) next.mpesa = phoneErr
    if (email.trim() && !EMAIL_RE.test(email.trim())) {
      next.email = 'Enter a valid email, or leave it blank'
    }
    return next
  }

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    const fieldErrors = validate()
    setErrors(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) return
    if (!order.shopId || items.length === 0) {
      setError('This order is missing its shop. Please reload the page and try again.')
      return
    }
    if (overStock) {
      setError(`Only ${stockOf(overStock.product)} of "${overStock.product.name}" available. Please lower the quantity.`)
      return
    }

    if (!acceptedTerms) {
      setTermsError('Please tick the box to accept the terms.')
      return
    }

    setError('')
    setLoading(true)

    const contactName  = name.trim()
    const contactEmail: string | null = email.trim() || (isAuthenticated ? user!.email || null : null)

    // Map the chosen pickup location to the delivery fields the backend expects
    const deliveryAddress = selectedLocation!.address
    const deliveryCity    = selectedLocation!.city
    const deliveryState   = 'Nairobi'
    const deliveryZip     = selectedLocation!.zip

    setDelivery({
      customerName:    contactName,
      customerEmail:   contactEmail || '',
      customerPhone:   cleanMpesa,
      deliveryAddress,
      deliveryCity,
      deliveryState,
      deliveryZip,
    }, user?.id ?? null)

    try {
      const response = await mpesaAPI.initiateStkPush({
        phoneNumber: cleanMpesa,
        amount: total,
        orderPayload: {
          customerName:    contactName,
          customerEmail:   contactEmail,
          customerPhone:   cleanMpesa,
          deliveryAddress,
          deliveryCity,
          deliveryState,
          deliveryZip,
          shopId: order.shopId,
          pickupStationId: selectedLocation!.id,
          items: items.map((item) => ({
            productId: item.product.id,
            quantity:  item.quantity,
            price:     item.price,
          })),
          total,
          buyerId: user?.id ?? null,
        },
        legal: buildLegalAcceptance('CHECKOUT'),
      })

      if (order.shopToken) setShopToken(order.shopToken)
      setPendingPayment({
        source,
        amount: total,
        shopId: order.shopId,
        shopToken: order.shopToken ?? null,
        shopName: order.shopName,
        items: items.map((item) => ({ product: item.product, quantity: item.quantity, price: item.price })),
      })
      setMpesaPhone(cleanMpesa)
      setCheckoutRequestId(response.data.checkoutRequestId)
      setOrderNumber(response.data.orderNumber)
      onClose()
      router.push('/checkout/processing')
    } catch (err: unknown) {
      const raw: unknown = (err as { response?: { data?: { message?: unknown } } })?.response?.data?.message
      const detail = Array.isArray(raw) ? raw[0] : typeof raw === 'string' ? raw : null
      const isTechnical = typeof detail === 'string' &&
        (detail.includes('{') || detail.includes('errorCode') || detail.includes('STK push'))
      setError(isTechnical || !detail
        ? 'Payment request failed. Please check your number and try again.'
        : detail
      )
    } finally {
      setLoading(false)
    }
  }

  const fieldClass = (err?: string) => `${inputBase} ${err ? inputErr : inputOk}`

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[55] bg-black/60 transition-opacity"
        onClick={() => { if (!loading) onClose() }}
        aria-hidden="true"
      />

      {/* Sheet */}
      <div className="pointer-events-none fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4">
        <div
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="pointer-events-auto flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl outline-none dark:bg-slate-900 sm:max-w-md sm:rounded-2xl"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-slate-700">
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-bold text-gray-900 dark:text-slate-100">
                {isBuyNow ? 'Buy now with M-Pesa' : 'Pay with M-Pesa'}
              </h2>
              {order.shopName && (
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
                  <span className="truncate">
                    Sold by{' '}
                    <span className="font-medium text-gray-700 dark:text-slate-200">{order.shopName}</span>
                  </span>
                  {order.shopVerified && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30">
                      <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                      Verified Seller
                    </span>
                  )}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close"
              disabled={loading}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex-1 space-y-4 overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 sm:pb-5"
          >
            {/* ── Order summary ── */}
            <section aria-label="Order summary" className="rounded-xl border border-gray-200 dark:border-slate-700">
              <ul className="max-h-48 divide-y divide-gray-100 overflow-y-auto dark:divide-slate-800">
                {items.map((item) => {
                  const stock    = stockOf(item.product)
                  const lowStock = stock > 0 && stock <= LOW_STOCK_THRESHOLD
                  return (
                    <li key={item.product.id} className="flex gap-3 p-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-slate-800">
                        {item.product.thumbnailUrl && (
                          <Image src={item.product.thumbnailUrl} alt="" fill sizes="56px" className="object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-medium text-gray-900 dark:text-slate-100">
                          {item.product.name}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
                          {formatPrice(item.price)} each
                          {!isBuyNow && <> · Qty {item.quantity}</>}
                        </p>
                        {lowStock && (
                          <p className="mt-0.5 text-xs font-medium text-orange-600 dark:text-orange-400">
                            Only {stock} left
                          </p>
                        )}
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-gray-900 dark:text-slate-100">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </li>
                  )
                })}
              </ul>

              {/* Quantity stepper — Buy Now only */}
              {isBuyNow && order.items[0] && (
                <div className="flex items-center justify-between border-t border-gray-100 px-3 py-2 dark:border-slate-800">
                  <span id={`${fieldId}-qty`} className="text-xs font-medium text-gray-700 dark:text-slate-300">
                    Quantity
                  </span>
                  <div role="group" aria-labelledby={`${fieldId}-qty`} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setBuyNowQty((q) => Math.max(1, q - 1))}
                      disabled={loading || buyNowQty <= 1}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold text-gray-900 dark:text-slate-100" aria-live="polite">
                      {buyNowQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBuyNowQty((q) => Math.min(buyNowMax, q + 1))}
                      disabled={loading || buyNowQty >= buyNowMax}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Rating row — single product with reviews */}
              {singleProduct && (singleProduct.reviewCount ?? 0) > 0 && (
                <div className="flex items-center gap-1.5 border-t border-gray-100 px-3 py-2 text-xs text-gray-500 dark:border-slate-800 dark:text-slate-400">
                  <StarRating rating={singleProduct.averageRating ?? 0} size="sm" />
                  <span>
                    {(singleProduct.averageRating ?? 0).toFixed(1)} · {formatReviewCount(singleProduct.reviewCount ?? 0)}{' '}
                    {singleProduct.reviewCount === 1 ? 'review' : 'reviews'}
                  </span>
                </div>
              )}
            </section>

            {/* ── Global error ── */}
            {error && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}

            {/* ── Full name ── */}
            <div>
              <label htmlFor={`${fieldId}-name`} className={labelCls}>
                Full name <span className="font-normal text-gray-400 dark:text-slate-500">(as on your ID — for parcel pickup)</span>
              </label>
              <input
                id={`${fieldId}-name`}
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: undefined })) }}
                className={fieldClass(errors.name)}
                autoComplete="name"
                placeholder="e.g. Jane Kamau"
                data-autofocus
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? `${fieldId}-name-err` : undefined}
                disabled={loading}
              />
              {errors.name && <p id={`${fieldId}-name-err`} className="mt-1 text-xs text-red-600">{errors.name}</p>}
            </div>

            {/* ── M-Pesa / contact phone ── */}
            <div>
              <label htmlFor={`${fieldId}-mpesa`} className={labelCls}>M-Pesa phone number</label>
              <input
                id={`${fieldId}-mpesa`}
                type="tel"
                inputMode="tel"
                value={mpesaPhone}
                onChange={(e) => { setMpesaPhoneState(e.target.value); setErrors((x) => ({ ...x, mpesa: undefined })) }}
                className={`${fieldClass(errors.mpesa)} py-3 text-base`}
                autoComplete="tel"
                placeholder="07XX XXX XXX"
                aria-invalid={!!errors.mpesa}
                aria-describedby={errors.mpesa ? `${fieldId}-mpesa-err` : undefined}
                disabled={loading}
              />
              {errors.mpesa && <p id={`${fieldId}-mpesa-err`} className="mt-1 text-xs text-red-600">{errors.mpesa}</p>}
            </div>

            {/* ── Email for receipt ── */}
            <div>
              <label htmlFor={`${fieldId}-email`} className={labelCls}>
                Email for receipt{' '}
                <span className="font-normal text-gray-400 dark:text-slate-500">(optional)</span>
              </label>
              <input
                id={`${fieldId}-email`}
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErrors((x) => ({ ...x, email: undefined })) }}
                className={fieldClass(errors.email)}
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? `${fieldId}-email-err` : undefined}
                disabled={loading}
              />
              {errors.email && <p id={`${fieldId}-email-err`} className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            {/* ── Pickup / delivery location (below the contact details) ── */}
            <div>
              <label htmlFor={`${fieldId}-location`} className={labelCls}>
                <MapPin className="mb-0.5 mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                Pickup / delivery location
              </label>
              <div className="relative">
                <select
                  id={`${fieldId}-location`}
                  value={locationId}
                  onChange={(e) => { setLocationId(e.target.value); setErrors((x) => ({ ...x, location: undefined })) }}
                  className={`${fieldClass(errors.location)} cursor-pointer appearance-none pr-9`}
                  disabled={loading}
                  aria-invalid={!!errors.location}
                  aria-describedby={errors.location ? `${fieldId}-location-err` : undefined}
                >
                  <option value="" disabled>Choose your pickup station…</option>
                  {PICKUP_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.label} · delivery {formatPrice(loc.fee)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                  aria-hidden="true"
                />
              </div>
              {selectedLocation && (
                <div className="mt-1.5 flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-xs dark:bg-slate-800/60">
                  <span className="text-gray-500 dark:text-slate-400">
                    Delivery to {selectedLocation.label}
                  </span>
                  <span className="font-semibold text-gray-900 dark:text-slate-100">
                    {formatPrice(deliveryFee)}
                  </span>
                </div>
              )}
              {errors.location && (
                <p id={`${fieldId}-location-err`} className="mt-1 text-xs text-red-600">{errors.location}</p>
              )}
            </div>

            {/* ── Total breakdown + pay ── */}
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-800 dark:bg-green-900/20">
              <div className="flex items-center justify-between text-sm text-green-800 dark:text-green-300">
                <span>Items subtotal</span>
                <span>{formatPrice(itemsTotal)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-sm text-green-800 dark:text-green-300">
                <span>Delivery to {selectedLocation?.label ?? '—'}</span>
                <span>{selectedLocation ? formatPrice(deliveryFee) : '—'}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-green-200 pt-2 dark:border-green-700">
                <span className="text-sm font-semibold text-green-900 dark:text-green-100">Total</span>
                <span className="text-lg font-bold text-green-900 dark:text-green-200">{formatPrice(total)}</span>
              </div>
            </div>

            <LegalAcceptanceCheckbox id={`${fieldId}-terms`} checked={acceptedTerms} onChange={(value) => { setAcceptedTerms(value); setTermsError(null) }} error={termsError} />

            <div>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-60"
              >
                {loading ? (
                  <><Spinner /> Sending M-Pesa prompt…</>
                ) : (
                  <><Lock className="h-4 w-4" aria-hidden="true" /> Pay {formatPrice(total)} with M-Pesa</>
                )}
              </button>
              <p className="mt-2 text-center text-xs text-gray-500 dark:text-slate-400" aria-live="polite">
                You&apos;ll get an M-Pesa prompt on{' '}
                <span className="font-medium text-gray-700 dark:text-slate-200">
                  {cleanMpesa && !validateKenyanPhone(cleanMpesa) ? mpesaPhone.trim() : 'your phone'}
                </span>
                . Enter your PIN to confirm.
              </p>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
