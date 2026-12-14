'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useAuthStore } from '@/stores/authStore'
import { useCartStore } from '@/stores/cartStore'
import { useSwitchAccount } from '@/hooks/useSwitchAccount'
import { useTheme } from '@/context/ThemeContext'
import { ChevronLeft, Moon, ShoppingBag, Sun } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { cn } from '@/lib/utils'

// `!` wins over the global `a { color }` rule in globals.css.
const navLink =
  'text-sm !text-gray-700 hover:!text-black dark:!text-slate-300 dark:hover:!text-white'

export function Header() {
  const buyer = useAuthStore((state) => state.user)
  const { switchAccount } = useSwitchAccount()
  const itemCount = useCartStore((state) => state.getItemCount())
  const shopToken = useCartStore((state) => state.shopToken)
  const { theme, toggleTheme } = useTheme()

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Left: Logo / Brand */}
          <Link href="/" className="flex shrink-0 items-center" aria-label="Quzaurban — home">
            <Image
              src="/brand/QU_navbar_light_mode_black_wheels_256w.png"
              alt="Quzaurban"
              width={128}
              height={36}
              className="block h-8 w-auto dark:hidden"
              priority
            />
            <Image
              src="/brand/QU_navbar_dark_mode_white_wheels_256w.png"
              alt="Quzaurban"
              width={128}
              height={36}
              className="hidden h-8 w-auto dark:block"
              priority
            />
          </Link>

          {/* Center: Back to Shop */}
          {shopToken && (
            <Link href={`/${shopToken}`} className={cn(navLink, 'flex items-center gap-1')}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to shop</span>
            </Link>
          )}

          <div className="flex items-center gap-3 sm:gap-5">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="text-gray-700 hover:text-black dark:text-slate-300 dark:hover:text-white"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>

            {buyer ? (
              <>
                <Link href="/account" className={cn(navLink, 'flex items-center gap-2')} title={buyer.username ? `@${buyer.username} · Your account` : 'Your account and delivery addresses'}>
                  <Avatar src={buyer.avatarUrl} name={buyer.name} fallback={buyer.email} size="xs" />
                  <span className="hidden max-w-[8rem] truncate sm:inline">{buyer.name?.split(' ')[0] || 'Account'}</span>
                </Link>
                <button onClick={() => switchAccount()} className={cn(navLink, 'hidden md:inline')} title="Sign out and let someone else sign in">
                  Switch account
                </button>
              </>
            ) : (
              <Link href="/checkout/account" className={navLink}>Sign in</Link>
            )}

            {/* Right: Cart */}
            <Link
              href="/cart"
              className={cn(navLink, 'flex items-center gap-2')}
              aria-label={`Cart${itemCount > 0 ? `, ${itemCount} items` : ''}`}
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gray-900 px-1.5 text-[11px] font-medium text-white dark:bg-white dark:text-slate-900">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
