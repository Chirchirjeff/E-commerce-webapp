import Image from 'next/image'
import Link from 'next/link'

export function Footer() {
  return (
    <footer className="bg-gray-50 dark:bg-slate-900 border-t border-gray-200 dark:border-slate-700 mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand column */}
          <div className="md:col-span-1">
            <Link href="/" className="inline-block mb-4">
              <Image
                src="/brand/QU_logo_light_mode.svg"
                alt="Quzaurban"
                width={140}
                height={40}
                className="block dark:hidden"
                priority
              />
              <Image
                src="/brand/QU_logo_dark_mode.svg"
                alt="Quzaurban"
                width={140}
                height={40}
                className="hidden dark:block"
                priority
              />
            </Link>
            <p className="text-sm text-gray-600 dark:text-slate-400">
              Shop from your favorite local sellers with ease.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">About</h3>
            <ul className="text-sm text-gray-600 dark:text-slate-400 space-y-2">
              <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Become a Seller</a></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Support</h3>
            <ul className="text-sm text-gray-600 dark:text-slate-400 space-y-2">
              <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Contact Us</a></li>
              <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">FAQs</a></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Legal</h3>
            <ul className="text-sm text-gray-600 dark:text-slate-400 space-y-2">
              <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Terms of Service</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-slate-700 mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center gap-2 text-sm text-gray-500 dark:text-slate-500">
          <p>&copy; {new Date().getFullYear()} Quzaurban. All rights reserved.</p>
          <p>Your Marketplace, Simplified</p>
        </div>
      </div>
    </footer>
  )
}
