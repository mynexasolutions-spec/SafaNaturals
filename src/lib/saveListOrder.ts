import { createAdminClient } from '@/lib/supabase/admin'

/** Numbers the rows 0..n-1 in the order of `ids`. Rows missing from `ids` (added meanwhile) go to the end. */
export async function saveListOrder(table: 'products' | 'categories', ids: string[]): Promise<string | null> {
  const db = createAdminClient()
  const { data, error } = await db.from(table).select('id, display_order').order('display_order').order('name')
  if (error) {
    return error.code === '42703'
      ? 'The database is not ready for ordering yet. Run the file supabase/migrations/20261226000000_products_display_order.sql in Supabase first.'
      : error.message
  }

  const position = new Map(ids.map((id, i) => [id, i]))
  const rows = [...data].sort((a, b) => (position.get(a.id) ?? ids.length) - (position.get(b.id) ?? ids.length))
  const results = await Promise.all(
    rows.flatMap((row, i) => (row.display_order === i ? [] : [db.from(table).update({ display_order: i }).eq('id', row.id)]))
  )
  return results.find((result) => result.error)?.error?.message ?? null
}
