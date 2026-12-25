import { isSupabaseConfigured } from '@/lib/supabase/config'
import {
  FALLBACK_CATEGORIES as BUILT_IN_CATEGORIES,
  FALLBACK_PRODUCTS as BUILT_IN_PRODUCTS,
  type FallbackProduct,
} from '@/constants/fallbackProducts'

/**
 * The built-in catalogue, only while no database is connected. With a database it is empty, so a product
 * or category that the admin hides or deletes is really gone from the website.
 */
export const FALLBACK_PRODUCTS: Record<string, FallbackProduct> = isSupabaseConfigured ? {} : BUILT_IN_PRODUCTS
export const FALLBACK_CATEGORIES: typeof BUILT_IN_CATEGORIES = isSupabaseConfigured ? [] : BUILT_IN_CATEGORIES

export const getFallbackProductBySlug = (slug: string): FallbackProduct | undefined => FALLBACK_PRODUCTS[slug]
