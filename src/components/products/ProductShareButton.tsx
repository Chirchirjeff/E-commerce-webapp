'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Mail, MessageCircle, Share2, X } from 'lucide-react'
import { buildShareUrl } from '@/lib/utmParams'
import { cn } from '@/lib/utils'

/** Campaign tag on links shared from the storefront (by buyers or anyone browsing). */
const SHARE_CAMPAIGN = 'product_share'

interface ProductShareButtonProps {
  productId: string
  productName: string
  /**
   * The shop's public slug (or the token the storefront was opened with).
   * The shared link is the product's own page inside that shop:
   * /{shop}/products/{productId}
   */
  shopToken?: string
  /** `button` is a full-width labelled button; `icon` is a round icon for product cards. */
  variant?: 'button' | 'icon'
  className?: string
}

/**
 * Share a single product.
 *
 * Anyone browsing can use it: the link is the product's public page, so no
 * account is needed. Each channel gets its own utm_source so the seller's
 * analytics can tell where the visit came from.
 */
export function ProductShareButton({
  productId,
  productName,
  shopToken,
  variant = 'button',
  className,
}: ProductShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isCopied, setIsCopied] = useState(false)
  const [canNativeShare, setCanNativeShare] = useState(false)
  const [baseLink, setBaseLink] = useState('')

  // Built on the client only: the link depends on the site's own address.
  useEffect(() => {
    if (!isOpen) return
    const path = shopToken
      ? `/${shopToken}/products/${productId}`
      : window.location.pathname
    setBaseLink(`${window.location.origin}${path}`)
    setCanNativeShare(typeof navigator.share === 'function')
  }, [isOpen, shopToken, productId])

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen])

  const close = () => {
    setIsOpen(false)
    setIsCopied(false)
  }

  const linkFor = (source: string) => buildShareUrl(baseLink, source, SHARE_CAMPAIGN)
  const message = `Check out ${productName} on Quzaurban`

  const handleCopy = async () => {
    const url = linkFor('direct_share')
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // Clipboard API is unavailable on plain-http pages and some in-app
      // browsers: fall back to a hidden field and the legacy copy command.
      const field = document.createElement('textarea')
      field.value = url
      field.setAttribute('readonly', '')
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      document.execCommand('copy')
      document.body.removeChild(field)
    }
    setIsCopied(true)
    setTimeout(() => setIsCopied(false), 2000)
  }

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title: productName, text: message, url: linkFor('share_sheet') })
      close()
    } catch {
      // The visitor dismissed the share sheet: leave the dialog open.
    }
  }

  const channels = baseLink
    ? [
        {
          name: 'WhatsApp',
          glyph: <MessageCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />,
          href: `https://wa.me/?text=${encodeURIComponent(`${message}: ${linkFor('whatsapp')}`)}`,
        },
        {
          name: 'Facebook',
          glyph: <span className="text-xl font-bold leading-none" aria-hidden="true">f</span>,
          href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(linkFor('facebook'))}`,
        },
        {
          name: 'X',
          glyph: <span className="text-lg leading-none" aria-hidden="true">𝕏</span>,
          href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(linkFor('twitter'))}`,
        },
        {
          name: 'Email',
          glyph: <Mail className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />,
          href: `mailto:?subject=${encodeURIComponent(message)}&body=${encodeURIComponent(linkFor('email'))}`,
        },
      ]
    : []

  const open = (e: React.MouseEvent) => {
    // On product cards the button sits on top of a clickable image.
    e.preventDefault()
    e.stopPropagation()
    setIsOpen(true)
  }

  return (
    <>
      {variant === 'icon' ? (
        <button
          type="button"
          onClick={open}
          aria-label={`Share ${productName}`}
          title="Share this product"
          className={cn(
            'inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-gray-900 shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-slate-950/90 dark:text-white dark:hover:bg-slate-950',
            className
          )}
        >
          <Share2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={open}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800',
            className
          )}
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          Share this product
        </button>
      )}

      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
            // The dialog is portalled, but React still bubbles its clicks to the
            // product card or modal that rendered it: stop them here.
            onClick={(e) => {
              e.stopPropagation()
              close()
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Share ${productName}`}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl dark:bg-slate-900 sm:rounded-2xl sm:pb-5"
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    Share this product
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-sm text-gray-500 dark:text-slate-400">
                    {productName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className="-mr-1 -mt-1 rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Channels */}
              <div className="grid grid-cols-4 gap-2">
                {channels.map(({ name, glyph, href }) => (
                  <a
                    key={name}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 rounded-lg px-1 py-3 text-xs font-medium !text-gray-700 transition-colors hover:bg-gray-100 dark:!text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span
                      className={cn(
                        'flex h-11 w-11 items-center justify-center rounded-full',
                        name === 'WhatsApp'
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-100 text-gray-900 dark:bg-slate-800 dark:text-white'
                      )}
                    >
                      {glyph}
                    </span>
                    {name}
                  </a>
                ))}
              </div>

              {/* Copy link */}
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-2 pl-3 dark:border-slate-700 dark:bg-slate-800">
                <span className="min-w-0 flex-1 truncate text-sm text-gray-600 dark:text-slate-300">
                  {baseLink.replace(/^https?:\/\//, '')}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!baseLink}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700 disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                >
                  {isCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {isCopied ? 'Copied' : 'Copy link'}
                </button>
              </div>
              <span role="status" className="sr-only">
                {isCopied ? 'Link copied' : ''}
              </span>

              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="mt-3 w-full rounded-lg py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  More options…
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
