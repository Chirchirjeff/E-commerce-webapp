'use client'

import Link from 'next/link'
import { requiredLegalDocuments, type LegalAudience } from '@/content/legal/documents'

interface Props {
  checked: boolean
  onChange: (checked: boolean) => void
  audience?: LegalAudience
  id?: string
  /** Shown under the box when the form was submitted without ticking it. */
  error?: string | null
  className?: string
}

/**
 * "I agree to the terms" box. It covers the contractual documents only.
 * The Privacy Policy is linked as information: reading it is not consent,
 * and nothing optional (marketing, measurement) is switched on by ticking.
 */
export function LegalAcceptanceCheckbox({ checked, onChange, audience = 'buyer', id = 'legal-acceptance', error, className }: Props) {
  const documents = requiredLegalDocuments(audience)
  return (
    <div className={className}>
      <label htmlFor={id} className="flex items-start gap-2 text-sm text-gray-700 dark:text-slate-300">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-primary-600"
        />
        <span>
          I am 18 or older and I have read and agree to the{' '}
          {documents.map((doc, index) => (
            <span key={doc.key}>
              {index > 0 && (index === documents.length - 1 ? ' and the ' : ', the ')}
              <Link href={`/legal/${doc.key}`} target="_blank" className="font-medium underline underline-offset-2">{doc.title}</Link>
            </span>
          ))}
          .
        </span>
      </label>
      <p className="mt-1.5 pl-6 text-xs text-gray-500 dark:text-slate-400">
        How we use your details is explained in our{' '}
        <Link href="/legal/privacy-policy" target="_blank" className="underline underline-offset-2">Privacy Policy</Link>.
      </p>
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 pl-6 text-xs text-red-600">{error}</p>}
    </div>
  )
}
