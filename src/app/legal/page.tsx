import type { Metadata } from 'next'
import Link from 'next/link'
import { LEGAL_CATEGORIES, LEGAL_DOCUMENTS, LEGAL_STATUS } from '@/content/legal/documents'

export const metadata: Metadata = {
  title: 'Terms, privacy and policies',
  description: 'The terms, privacy notices and policies that apply to Quzaurban.',
}

export default function LegalIndexPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Terms, privacy and policies</h1>
      <p className="mt-2 text-gray-600 dark:text-slate-400">
        These documents explain how Quzaurban works, what we do with personal data, and the rights and
        responsibilities of buyers and sellers.
      </p>
      {LEGAL_STATUS === 'DRAFT' && (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          These documents are drafts awaiting legal review and are not yet in force.
        </p>
      )}
      {LEGAL_CATEGORIES.map((category) => {
        const documents = LEGAL_DOCUMENTS.filter((doc) => doc.category === category.id)
        if (documents.length === 0) return null
        return (
          <section key={category.id} className="mt-10">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{category.title}</h2>
            <ul className="mt-3 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {documents.map((doc) => (
                <li key={doc.key}>
                  <Link href={`/legal/${doc.key}`} className="block px-5 py-4 !text-gray-900 hover:bg-gray-50 dark:!text-white dark:hover:bg-slate-800">
                    <span className="block font-medium">{doc.title}</span>
                    {doc.summary && <span className="mt-0.5 block text-sm text-gray-600 dark:text-slate-400">{doc.summary}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
