const PAGE = 1000

/** Supabase returns at most 1000 rows per request; this reads all of them. The query needs a fixed order. */
export async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const rows: T[] = []
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1)
    if (error) {
      console.error('Could not read all rows:', error.message)
      return rows
    }
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE) return rows
  }
}
