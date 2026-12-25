import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { ADMIN_COOKIE, passwordStamp, readAdminToken } from '@/lib/adminSession'

export type AdminAccount = { id: string; email: string; full_name: string; password_hash: string }

/** The signed-in admin, checked against the database so a removed account or changed password stops working at once. */
export const getCurrentAdmin = cache(async (): Promise<AdminAccount | null> => {
  const session = readAdminToken((await cookies()).get(ADMIN_COOKIE)?.value)
  if (!session) return null

  const { data } = await createAdminClient()
    .from('users')
    .select('id, email, full_name, password_hash, is_active')
    .eq('id', session.id)
    .eq('role', 'admin')
    .maybeSingle()

  if (!data || data.is_active === false || passwordStamp(data.password_hash) !== session.stamp) return null
  return data
})

export async function isAdminAuthenticated(): Promise<boolean> {
  try {
    return Boolean(await getCurrentAdmin())
  } catch {
    return false
  }
}

export const UNAUTHORIZED_ERROR = 'Unauthorized: Admin access required.'

/**
 * First line of every admin page that reads data. The check in the layout is not enough: Next.js draws the page
 * at the same time as the layout, so its data would still be sent to a session that is no longer valid.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdminAuthenticated())) redirect('/admin/login')
}
