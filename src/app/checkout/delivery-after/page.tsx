'use client'

/**
 * /checkout/delivery-after
 *
 * Since the buyer already chose their pickup/delivery location during checkout,
 * we auto-submit the delivery details captured in checkoutStore and immediately
 * redirect to the order confirmation page — no second form required.
 *
 * Works for both authenticated and guest buyers:
 * - Authenticated: standard JWT authorisation.
 * - Guest: the unguessable trackingToken stored in checkoutStore acts as
 *   proof-of-purchase and authorises the PATCH call without an account.
 */

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCheckoutStore } from '@/stores/checkoutStore'
import { useAuthStore } from '@/stores/authStore'
import { ordersAPI } from '@/lib/api'

export default function DeliveryAfterPage() {
  const router = useRouter()

  const pendingOrderId               = useCheckoutStore((s) => s.pendingOrderId)
  const pendingOrderTrackingToken    = useCheckoutStore((s) => s.pendingOrderTrackingToken)
  const setPendingOrderId            = useCheckoutStore((s) => s.setPendingOrderId)
  const setPendingOrderTrackingToken = useCheckoutStore((s) => s.setPendingOrderTrackingToken)
  const setOrderShopToken            = useCheckoutStore((s) => s.setOrderShopToken)
  const shopToken                    = useCheckoutStore((s) => s.shopToken)
  const savedDelivery                = useCheckoutStore((s) => s.delivery)

  const user = useAuthStore((s) => s.user)

  const [hydrated, setHydrated] = useState(false)
  const [error, setError]       = useState('')
  const submitted               = useRef(false)

  useEffect(() => { setHydrated(true) }, [])

  useEffect(() => {
    if (!hydrated) return
    // No pending order — direct navigation or already processed
    if (!pendingOrderId) { router.replace('/'); return }

    // Guard against double-submission (React Strict Mode double-invoke in dev)
    if (submitted.current) return
    submitted.current = true

    const orderId = pendingOrderId
    const token   = pendingOrderTrackingToken

    const run = async () => {
      try {
        if (savedDelivery) {
          await ordersAPI.updateDelivery(orderId, {
            deliveryAddress: savedDelivery.deliveryAddress,
            deliveryCity:    savedDelivery.deliveryCity,
            deliveryState:   savedDelivery.deliveryState,
            deliveryZip:     savedDelivery.deliveryZip,
            deliveryName:    savedDelivery.customerName,
            deliveryPhone:   savedDelivery.customerPhone,
            ...(token ? { trackingToken: token } : {}),
          })
        }
      } catch {
        // Non-fatal — delivery details were already set during STK push
        // order creation from the callbackMetadata. We proceed regardless.
      }

      if (shopToken) setOrderShopToken(orderId, shopToken)
      setPendingOrderId(null)
      setPendingOrderTrackingToken(null)

      if (token && !user) {
        router.replace(`/order/${orderId}?trackingToken=${encodeURIComponent(token)}&new=1`)
      } else {
        router.replace(`/order/${orderId}?new=1`)
      }
    }

    run().catch(() => {
      submitted.current = false
      setError('Something went wrong redirecting your order. Please go to your order history.')
    })
  }, [hydrated, pendingOrderId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Error fallback — only shown if redirect fails entirely
  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-sm text-red-600">{error}</p>
        <a href="/" className="text-sm font-medium text-primary-600 underline">Go to home</a>
      </div>
    )
  }

  // Spinner while auto-redirecting
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4">
      <div className="flex flex-col items-center gap-3">
        {/* Success checkmark */}
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-900">Payment confirmed! 🎉</h1>
        <p className="text-sm text-gray-500">Taking you to your order…</p>
        {/* Spinner */}
        <svg className="mt-1 h-5 w-5 animate-spin text-green-600" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
      </div>
    </div>
  )
}
