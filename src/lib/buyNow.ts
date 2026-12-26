/** "Buy Now": one pack ordered on its own. The customer's cart is neither used nor changed. */
export type BuyNow = { variantId: string; quantity: number }

export const buyNowUrl = ({ variantId, quantity }: BuyNow) => `/checkout?buy=${encodeURIComponent(variantId)}&qty=${quantity}`

/** Reads the address of the checkout page. Null means a normal checkout of the whole cart. */
export function readBuyNow(params: Record<string, string | string[] | undefined>): BuyNow | null {
  if (typeof params.buy !== 'string' || !params.buy) return null
  return { variantId: params.buy, quantity: Number(params.qty ?? 1) }
}
