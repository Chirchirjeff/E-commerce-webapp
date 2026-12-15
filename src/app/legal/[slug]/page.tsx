import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LEGAL_DOCUMENTS, getLegalDocument } from '@/content/legal/documents'

export const dynamicParams = false

export function generateStaticParams() {
  return LEGAL_DOCUMENTS.map((doc) => ({ slug: doc.key }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const doc = getLegalDocument(params.slug)
  return doc ? { title: doc.title, description: doc.summary } : {}
}

export default function LegalDocumentPage({ params }: { params: { slug: string } }) {
  const doc = getLegalDocument(params.slug)
  if (!doc) notFound()

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="text-sm">
        <Link href="/legal" className="underline underline-offset-4">All terms and policies</Link>
      </nav>
      <h1 className="mt-4 text-3xl font-bold text-gray-900 dark:text-white">{doc.title}</h1>
      <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">Version {doc.version}</p>

      {doc.headings.length > 3 && (
        <details className="mt-6 rounded-xl border border-gray-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
          <summary className="cursor-pointer font-medium text-gray-900 dark:text-white">Contents</summary>
          <ol className="mt-3 space-y-1.5">
            {doc.headings.map((heading) => (
              <li key={heading.id}>
                <a href={`#${heading.id}`} className="!text-gray-700 hover:underline dark:!text-slate-300">{heading.text}</a>
              </li>
            ))}
          </ol>
        </details>
      )}

      {/* The HTML is generated at build time from our own reviewed Markdown
          (legal/scripts/sync-legal.mjs), which escapes all text. */}
      <article className="legal-prose mt-8" dangerouslySetInnerHTML={{ __html: doc.html }} />
    </div>
  )
}
