/**
 * Runs a products query in the order set in Admin > Products.
 * Falls back to the name while the display_order column is not in the database yet
 * (supabase/migrations/20261226000000_products_display_order.sql).
 */
export async function inProductOrder<T extends { error: { code?: string } | null }>(
  run: (column: 'display_order' | 'name') => PromiseLike<T>
): Promise<T> {
  const result = await run('display_order')
  return result.error?.code === '42703' ? run('name') : result
}
