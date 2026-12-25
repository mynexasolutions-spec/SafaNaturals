import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'

const WINDOW_MS = 15 * 60 * 1000
const MAX_PER_EMAIL = 8
const MAX_PER_ADDRESS = 40

type Kind = 'admin' | 'customer'

const emailKey = (kind: Kind, email: string) => `${kind}:email:${email}`

async function addressKey(kind: string) {
  const forwarded = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded ? `${kind}:ip:${forwarded}` : null
}

async function failures(key: string, windowMs = WINDOW_MS) {
  const since = new Date(Date.now() - windowMs).toISOString()
  const { count } = await createAdminClient()
    .from('login_attempts')
    .select('*', { count: 'exact', head: true })
    .eq('key', key)
    .gte('created_at', since)
  return count ?? 0
}

/** True after too many wrong passwords for one email, or from one network address, in the last 15 minutes. */
export async function loginBlocked(kind: Kind, email: string): Promise<boolean> {
  const address = await addressKey(kind)
  const [byEmail, byAddress] = await Promise.all([failures(emailKey(kind, email)), address ? failures(address) : 0])
  return byEmail >= MAX_PER_EMAIL || byAddress >= MAX_PER_ADDRESS
}

export async function recordLoginFailure(kind: Kind, email: string) {
  const address = await addressKey(kind)
  const db = createAdminClient()
  await db.from('login_attempts').insert([{ key: emailKey(kind, email) }, ...(address ? [{ key: address }] : [])])
  await db.from('login_attempts').delete().lt('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
}

export async function clearLoginFailures(kind: Kind, email: string) {
  await createAdminClient().from('login_attempts').delete().eq('key', emailKey(kind, email))
}

type RequestLimit = { action: string; perHour: number }

// Generous on purpose: on mobile data many real customers share one network address
export const SIGNUP_LIMIT: RequestLimit = { action: 'signup', perHour: 20 }
export const OTP_LIMIT: RequestLimit = { action: 'otp', perHour: 20 }
export const ORDER_LIMIT: RequestLimit = { action: 'order', perHour: 20 }
export const MESSAGE_LIMIT: RequestLimit = { action: 'message', perHour: 10 }
export const NEWSLETTER_LIMIT: RequestLimit = { action: 'newsletter', perHour: 20 }

/** Counts this request and tells whether its network address sent too many of them in the last hour. */
export async function tooManyRequests({ action, perHour }: RequestLimit): Promise<boolean> {
  const key = await addressKey(action)
  if (!key) return false
  if ((await failures(key, 60 * 60 * 1000)) >= perHour) return true
  const db = createAdminClient()
  await db.from('login_attempts').insert({ key })
  await db.from('login_attempts').delete().lt('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
  return false
}
