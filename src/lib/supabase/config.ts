/**
 * False until NEXT_PUBLIC_SUPABASE_URL is set in .env.local. While it is false the storefront
 * runs on the built-in catalogue (constants/fallbackProducts.ts) and nothing is saved.
 */
export const isSupabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)

/** Answers straight away instead of retrying a host that does not exist. */
export const notConfiguredFetch: typeof fetch = async () =>
  Response.json({ message: 'Supabase is not configured' }, { status: 400 })

export const NOT_LIVE_YET = {
  account: 'Customer accounts are not open yet. You can still browse and add products to your cart.',
  order: 'Online orders are not open yet. Please message us on WhatsApp to place your order.',
  message: 'This form is not live yet. Please message us on WhatsApp instead.',
  newsletter: 'Newsletter sign-up is not open yet. Please check back soon.',
}
