import { ASSETS } from '@/constants/assets'

/** What the shared product card needs. Used on the home page, the shop page and "You May Also Like". */
export type CardProduct = {
  id: string
  slug: string
  name: string
  type: string | null
  image: string
  rating: number
  reviewCount: number
  variants: { id: string; name: string; price: number; originalPrice: number | null; stock: number | null }[]
}

export type ProductRow = {
  id: string
  slug: string
  name: string
  featured_image_url: string | null
  average_rating: number | null
  review_count: number | null
  product_variants: { id: string; variant_name: string; price: number; original_price: number | null; stock_quantity: number | null; is_active: boolean }[] | null
  product_information: { label: string; value: string }[] | null
}

/** Columns to select from `products` for a ProductRow */
export const CARD_COLUMNS = `id, slug, name, featured_image_url, average_rating, review_count,
  product_variants (id, variant_name, price, original_price, stock_quantity, is_active),
  product_information (label, value)`

export function toCardProduct(row: ProductRow): CardProduct {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    type: row.product_information?.find((info) => info.label.toLowerCase() === 'type')?.value ?? null,
    image: row.featured_image_url || ASSETS.icon,
    rating: Number(row.average_rating) || 0,
    reviewCount: Number(row.review_count) || 0,
    variants: (row.product_variants ?? [])
      .filter((v) => v.is_active)
      .sort((a, b) => Number(a.price) - Number(b.price))
      .map((v) => ({
        id: v.id,
        name: v.variant_name,
        price: Number(v.price),
        originalPrice: v.original_price === null ? null : Number(v.original_price),
        stock: v.stock_quantity,
      })),
  }
}
