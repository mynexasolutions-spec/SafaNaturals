import { createBrowserClient } from '@supabase/ssr'
import { isSupabaseConfigured, notConfiguredFetch } from './config'

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.dummy'

  return createBrowserClient(
    url,
    key,
    isSupabaseConfigured ? undefined : { global: { fetch: notConfiguredFetch } }
  )
}
