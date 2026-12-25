import { cache } from 'react'
import { cookies } from 'next/headers'
import { createAdminClient } from './supabase/admin'
import { signToken, verifyToken } from './jwt'
import { getPreviewDraft, PREVIEW_USER } from './preview'

export type AuthUser = {
  id: string
  email: string
  full_name: string
  role: string
  phone?: string
}

export const USER_COOKIE = 'user_session'
const SESSION_SECONDS = 60 * 60 * 24 * 30

export async function setUserSession(user: AuthUser) {
  const token = signToken(
    'customer',
    { sub: user.id, email: user.email.toLowerCase(), full_name: user.full_name, phone: user.phone || '' },
    SESSION_SECONDS
  )
  ;(await cookies()).set(USER_COOKIE, token, {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_SECONDS,
  })
}

export async function clearUserSession() {
  ;(await cookies()).delete(USER_COOKIE)
}

/** The customer in the signed session cookie, without asking the database. */
export async function getAuthUser(): Promise<AuthUser | null> {
  try {
    const claims = verifyToken('customer', (await cookies()).get(USER_COOKIE)?.value)
    if (!claims || typeof claims.sub !== 'string') return null
    return {
      id: claims.sub,
      email: String(claims.email || ''),
      full_name: String(claims.full_name || 'Customer'),
      role: 'customer',
      phone: String(claims.phone || ''),
    }
  } catch {
    return null
  }
}

/** The signed-in customer, or null when the account was deactivated or deleted. */
export const getEffectiveUser = cache(async (): Promise<AuthUser | null> => {
  // The admin's live preview shows account pages with a sample customer
  if (await getPreviewDraft()) return PREVIEW_USER

  const session = await getAuthUser()
  if (!session) return null
  try {
    const { data, error } = await createAdminClient().from('users').select('is_active').eq('id', session.id).maybeSingle()
    // Keep the signed session when the database cannot be reached
    if (error) return session
    return data && data.is_active !== false ? session : null
  } catch {
    return session
  }
})
