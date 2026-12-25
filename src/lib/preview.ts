import { cache } from 'react'
import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyToken } from '@/lib/jwt'
import { PREVIEW_HEADER } from '@/lib/previewShared'

/**
 * Live preview: the admin form saves what is being typed as a draft, and the storefront page inside the
 * preview frame draws that draft on top of the saved data. src/proxy.ts signs the header only for a
 * signed-in admin, so visitors can never see a draft.
 */
export type PreviewDraft = {
  /** Unsaved site content, by section key */
  content?: Record<string, unknown>
  /** Unsaved rows: matched by id and drawn over the saved ones; a row without a match is added */
  rows?: Record<string, Record<string, unknown>[]>
}

/** Sample customer for the account pages inside the preview. It owns nothing in the database. */
export const PREVIEW_USER = {
  id: '00000000-0000-4000-8000-000000000000',
  email: 'customer@example.com',
  full_name: 'Sample Customer',
  role: 'customer',
  phone: '',
}

export const getPreviewDraft = cache(async (): Promise<PreviewDraft | null> => {
  let id: unknown
  try {
    id = verifyToken('preview', (await headers()).get(PREVIEW_HEADER))?.id
  } catch {
    return null // Outside a request, e.g. while building the sitemap
  }
  if (!id) return null
  const { data } = await createAdminClient().from('preview_drafts').select('data').eq('id', id).maybeSingle()
  return (data?.data as PreviewDraft) ?? {}
})

/** Draws the unsaved rows of a table over the saved ones. Outside the preview the rows come back unchanged. */
export async function withDraftRows<T extends object>(table: string, rows: T[]): Promise<T[]> {
  const drafts = (await getPreviewDraft())?.rows?.[table]
  if (!drafts?.length) return rows
  const result = rows.map((row) => {
    const draft = drafts.find((d) => d.id && d.id === (row as { id?: unknown }).id)
    return draft ? { ...row, ...draft } : row
  })
  for (const draft of drafts) {
    if (!rows.some((row) => (row as { id?: unknown }).id === draft.id)) result.push(draft as T)
  }
  return result
}
