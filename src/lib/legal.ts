import { requiredLegalDocuments, type LegalAudience } from '@/content/legal/documents'

export type LegalAcceptanceContext = 'REGISTRATION' | 'CHECKOUT' | 'REACCEPTANCE'

export interface LegalAcceptancePayload {
  documents: Array<{ key: string; version: string }>
  context: LegalAcceptanceContext
  channel: 'buyer-web'
}

/**
 * The `legal` object sent with registration and payment requests once the
 * buyer has ticked the acceptance box. It names the exact versions shown, so
 * the server can keep a record of what was agreed to and when.
 */
export function buildLegalAcceptance(
  context: LegalAcceptanceContext,
  audience: LegalAudience = 'buyer',
): LegalAcceptancePayload {
  return {
    documents: requiredLegalDocuments(audience).map((doc) => ({ key: doc.key, version: doc.version })),
    context,
    channel: 'buyer-web',
  }
}
