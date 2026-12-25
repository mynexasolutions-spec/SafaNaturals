'use server'

import { revalidatePath } from 'next/cache'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { readContent, writeContent } from '@/lib/contentStore'
import { HOME_DEFAULTS, HOME_SECTION_KEYS, normalizeLayout, sanitizeLike, type HomeContent, type HomeSectionKey } from '@/lib/homeContent'

type SaveResult = { success: true; section: unknown } | { success: false; error: string }

export async function saveHomeSection(key: string, data: unknown): Promise<SaveResult> {
  if (!(await isAdminAuthenticated())) return { success: false, error: UNAUTHORIZED_ERROR }
  if (!HOME_SECTION_KEYS.includes(key as HomeSectionKey)) return { success: false, error: 'Unknown home section.' }

  const sectionKey = key as HomeSectionKey

  try {
    const stored = ((await readContent('home')) ?? {}) as Record<string, unknown>

    let clean: unknown = sanitizeLike(data, HOME_DEFAULTS[sectionKey])
    if (sectionKey === 'layout') clean = normalizeLayout(clean as HomeContent['layout'])

    const { error } = await writeContent('home', { ...stored, [sectionKey]: clean })
    if (error) return { success: false, error }

    revalidatePath('/', 'layout')
    revalidatePath('/admin/home-customization')
    return { success: true, section: clean }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Failed to save this section.' }
  }
}
