import type { createAdminClient } from '@/lib/supabase/admin'

type AdminClient = ReturnType<typeof createAdminClient>
export type StockLine = { variant_id: string | null; quantity: number | string }

const ATTEMPTS = 5

/** Changes the stock only if nobody else changed it since it was read, and tries again when somebody did. */
async function changeStock(admin: AdminClient, variantId: string, delta: number): Promise<boolean> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const { data: variant, error } = await admin.from('product_variants').select('stock_quantity').eq('id', variantId).maybeSingle()
    if (error || !variant) return false
    const next = Number(variant.stock_quantity) + delta
    if (next < 0) return false
    const { data: updated } = await admin
      .from('product_variants')
      .update({ stock_quantity: next })
      .eq('id', variantId)
      .eq('stock_quantity', variant.stock_quantity)
      .select('id')
    if (updated?.length) return true
  }
  return false
}

/** Units per pack size; the same pack can be on several lines. */
function unitsByVariant(lines: StockLine[]): [string, number][] {
  const units = new Map<string, number>()
  for (const { variant_id, quantity } of lines) {
    if (variant_id && Number(quantity) > 0) units.set(variant_id, (units.get(variant_id) ?? 0) + Number(quantity))
  }
  return [...units]
}

/** Takes every line out of stock, or nothing at all when one of them is not available any more. */
export async function takeStock(admin: AdminClient, lines: StockLine[]): Promise<boolean> {
  const taken: StockLine[] = []
  for (const [variant_id, quantity] of unitsByVariant(lines)) {
    if (!(await changeStock(admin, variant_id, -quantity))) {
      await returnStock(admin, taken)
      return false
    }
    taken.push({ variant_id, quantity })
  }
  return true
}

/** Puts the lines back into stock and tells how many units could not be returned (e.g. the pack was deleted). */
export async function returnStock(admin: AdminClient, lines: StockLine[]): Promise<{ returned: number; failed: number }> {
  const result = { returned: 0, failed: 0 }
  for (const [variantId, quantity] of unitsByVariant(lines)) {
    if (await changeStock(admin, variantId, quantity)) result.returned += quantity
    else {
      result.failed += quantity
      console.error(`Could not return ${quantity} unit(s) of variant ${variantId} to stock`)
    }
  }
  return result
}
