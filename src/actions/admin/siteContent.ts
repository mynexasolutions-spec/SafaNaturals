'use server'

import { revalidatePath } from 'next/cache'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { writeContent } from '@/lib/contentStore'
import { sanitizeLike } from '@/lib/sanitizeContent'
import { SITE_DEFAULTS, SITE_SECTION_KEYS, type SiteContent, type SiteSectionKey } from '@/lib/siteContent'
import { cleanUiText } from '@/lib/uiText'

type SaveResult = { success: true; section: unknown } | { success: false; error: string }

/** Saves one section of Admin > Website Pages. */
export async function saveSiteSection(key: string, data: unknown): Promise<SaveResult> {
  if (!(await isAdminAuthenticated())) return { success: false, error: UNAUTHORIZED_ERROR }

  let clean: unknown
  if (key === 'uiText') clean = cleanUiText(data)
  else if (SITE_SECTION_KEYS.includes(key as SiteSectionKey)) clean = sanitizeLike(data, SITE_DEFAULTS[key as SiteSectionKey])
  else return { success: false, error: 'Unknown section.' }

  if (key === 'brand' && !(clean as SiteContent['brand']).siteName) return { success: false, error: 'Please enter the brand name.' }

  const { error } = await writeContent(key, clean)
  if (error) return { success: false, error }

  revalidatePath('/', 'layout')
  return { success: true, section: clean }
}
