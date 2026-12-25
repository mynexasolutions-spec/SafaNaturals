'use server'

import { revalidatePath } from 'next/cache'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { JOURNAL, type JournalTable } from '@/lib/journalTypes'
import { sanitizeLike } from '@/lib/sanitizeContent'
import { slugify } from '@/lib/slugify'
import { createAdminClient } from '@/lib/supabase/admin'

type Result = { success: boolean; error?: string; id?: string }

const FAILED = 'Something went wrong. Please try again.'

/** Checks the admin and the table name; both come from the browser. */
async function denied(table: string): Promise<Result | null> {
  if (!(await isAdminAuthenticated())) return { success: false, error: UNAUTHORIZED_ERROR }
  return Object.hasOwn(JOURNAL, table) ? null : { success: false, error: FAILED }
}

function done(table: JournalTable, error: { message: string } | null, id?: string): Result {
  if (error) return { success: false, error: error.message }
  revalidatePath('/', 'layout')
  revalidatePath(JOURNAL[table].adminPath)
  return { success: true, id }
}

/** Creates a recipe or article (no id) or updates one. The page address is made once and never changes, so links keep working. */
export async function saveJournalEntry(table: JournalTable, id: string | null, data: unknown): Promise<Result> {
  const refused = await denied(table)
  if (refused) return refused

  const { template, titleKey, item } = JOURNAL[table]
  const row: Record<string, unknown> = { ...sanitizeLike(data, template) }
  const title = row[titleKey] as string
  if (!title) return { success: false, error: `Please enter a ${titleKey}.` }
  if (!row.image) return { success: false, error: `Please add a photo for this ${item}.` }
  if ('product_slug' in row) row.product_slug = row.product_slug || null

  const db = createAdminClient().from(table)
  if (id) {
    const { error } = await db.update({ ...row, updated_at: new Date().toISOString() }).eq('id', id)
    return done(table, error, id)
  }

  const { data: last } = await db.select('display_order').order('display_order', { ascending: false }).limit(1).maybeSingle()
  const display_order = (last?.display_order ?? -1) + 1
  const slug = slugify(title, item)
  let { data: created, error } = await db.insert({ ...row, slug, display_order }).select('id').single()
  if (error?.code === '23505') {
    ;({ data: created, error } = await db.insert({ ...row, slug: `${slug}-${Date.now().toString(36)}`, display_order }).select('id').single())
  }
  return done(table, error, created?.id)
}

export async function deleteJournalEntry(table: JournalTable, id: string): Promise<Result> {
  const refused = await denied(table)
  if (refused) return refused
  const { error } = await createAdminClient().from(table).delete().eq('id', id)
  return done(table, error)
}

export async function setJournalEntryActive(table: JournalTable, id: string, isActive: boolean): Promise<Result> {
  const refused = await denied(table)
  if (refused) return refused
  const { error } = await createAdminClient().from(table).update({ is_active: isActive }).eq('id', id)
  return done(table, error)
}

export async function moveJournalEntry(table: JournalTable, id: string, delta: -1 | 1): Promise<Result> {
  const refused = await denied(table)
  if (refused) return refused

  const db = createAdminClient().from(table)
  const { data: rows, error } = await db.select('id, display_order').order('display_order').order('created_at')
  if (error || !rows) return { success: false, error: error?.message ?? FAILED }
  const from = rows.findIndex((row) => row.id === id)
  const to = from + (delta === 1 ? 1 : -1)
  if (from === -1 || to < 0 || to >= rows.length) return { success: true }
  ;[rows[from], rows[to]] = [rows[to], rows[from]]

  const results = await Promise.all(
    rows.flatMap((row, i) => (row.display_order === i ? [] : [db.update({ display_order: i }).eq('id', row.id)]))
  )
  return done(table, results.find((result) => result.error)?.error ?? null)
}
