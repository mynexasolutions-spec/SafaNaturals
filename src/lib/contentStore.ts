import { cache } from 'react'
import { unstable_cache, updateTag } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { getPreviewDraft } from '@/lib/preview'

const CONTENT_TAG = 'site-content'

/** Kept between requests, because every page needs it. Saving in the admin clears it at once; edits made directly in Supabase show within 5 minutes. */
const readAll = unstable_cache(
  async (): Promise<Record<string, unknown>> => {
    const { data, error } = await createAdminClient().from('site_content').select('key, data')
    if (error) throw new Error(error.message)
    return Object.fromEntries(data.map((row) => [row.key, row.data]))
  },
  [CONTENT_TAG],
  { tags: [CONTENT_TAG], revalidate: 300 }
)

/** Every stored section, read once per request, with the admin's unsaved draft on top inside the live preview. */
export const loadContent = cache(async (): Promise<Record<string, unknown>> => {
  if (!isSupabaseConfigured) return {}
  try {
    const [saved, draft] = await Promise.all([readAll(), getPreviewDraft()])
    return { ...saved, ...draft?.content }
  } catch (error) {
    console.error('Could not read the website content, showing the defaults:', error instanceof Error ? error.message : error)
    return {}
  }
})

/** What is saved right now. Throws instead of returning defaults, so a failed read can never overwrite good content. */
export async function readContent(key: string): Promise<unknown> {
  const { data, error } = await createAdminClient().from('site_content').select('data').eq('key', key).maybeSingle()
  if (error) throw new Error(error.message)
  return data?.data ?? null
}

/** Only for server actions. */
export async function writeContent(key: string, data: unknown): Promise<{ error?: string }> {
  const { error } = await createAdminClient()
    .from('site_content')
    .upsert({ key, data, updated_at: new Date().toISOString() }, { onConflict: 'key' })
  if (error) return { error: error.message }
  updateTag(CONTENT_TAG)
  return {}
}
