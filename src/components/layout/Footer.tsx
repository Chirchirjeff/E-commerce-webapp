import Image from 'next/image'
import Link from 'next/link'
import { PrivacyPreferencesLink } from '@/components/legal/PrivacyPreferencesLink'

export function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand column */}
          <div className="md:col-span-1">
            <Link href="/" className="inline-block mb-4">
              <Image
                src="/brand/QU_logo_light_mode.svg"
                alt="Quzaurban"
                width={140}
                height={40}
                className="block h-9 w-auto dark:hidden"
                priority
              />
              <Image
                src="/brand/QU_logo_dark_mode.svg"
                alt="Quzaurban"
                width={140}
                height={40}
                className="hidden h-9 w-auto dark:block"
                priority
              />
            </Link>
            <p className="text-sm text-gray-600 dark:text-slate-400">
              Shops from sellers across Kenya, paid for with M-Pesa.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-medium text-gray-900 dark:text-white">About</h3>
            <ul className="text-sm text-gray-600 dark:text-slate-400 space-y-2">
              <li><a href="#" className="!text-gray-600 hover:!text-black hover:underline hover:underline-offset-4 dark:!text-slate-400 dark:hover:!text-white">About Us</a></li>
              <li><a href="#" className="!text-gray-600 hover:!text-black hover:underline hover:underline-offset-4 dark:!text-slate-400 dark:hover:!text-white">Become a Seller</a></li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-sm font-medium text-gray-900 dark:text-white">Support</h3>
            <ul className="text-sm text-gray-600 dark:text-slate-400 space-y-2">
              <li><Link href="/legal/legal-notices-and-contact" className="!text-gray-600 hover:!text-black hover:underline hover:underline-offset-4 dark:!text-slate-400 dark:hover:!text-white">Contact Us</Link></li>
              <li><a href="#" className="!text-gray-600 hover:!text-black hover:underline hover:underline-offset-4 dark:!text-slate-400 dark:hover:!text-white">FAQs</a></li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-sm font-medium text-gray-900 dark:text-white">Legal</h3>
            <ul className="text-sm text-gray-600 dark:text-slate-400 space-y-2">
              <li><Link href="/legal/general-terms" className="!text-gray-600 hover:!text-black hover:underline hover:underline-offset-4 dark:!text-slate-400 dark:hover:!text-white">Terms of Use</Link></li>
              <li><Link href="/legal/privacy-policy" className="!text-gray-600 hover:!text-black hover:underline hover:underline-offset-4 dark:!text-slate-400 dark:hover:!text-white">Privacy Policy</Link></li>
              <li><Link href="/legal/cookie-policy" className="!text-gray-600 hover:!text-black hover:underline hover:underline-offset-4 dark:!text-slate-400 dark:hover:!text-white">Cookie Policy</Link></li>
              <li><Link href="/legal/refunds-returns-cancellations" className="!text-gray-600 hover:!text-black hover:underline hover:underline-offset-4 dark:!text-slate-400 dark:hover:!text-white">Refunds and Returns</Link></li>
              <li><Link href="/legal" className="!text-gray-600 hover:!text-black hover:underline hover:underline-offset-4 dark:!text-slate-400 dark:hover:!text-white">All policies</Link></li>
              <li><PrivacyPreferencesLink className="text-left text-gray-600 hover:text-black hover:underline hover:underline-offset-4 dark:text-slate-400 dark:hover:text-white" /></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-gray-500 dark:text-slate-500">
          <p>&copy; {new Date().getFullYear()} Quzaurban. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
