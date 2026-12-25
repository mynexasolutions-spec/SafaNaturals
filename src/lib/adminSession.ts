import crypto from 'crypto'
import { signToken, verifyToken } from './jwt'

export const ADMIN_COOKIE = 'admin_session'
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 7

/** Changes with the password, so changing the password signs every other device out. */
export const passwordStamp = (passwordHash: string) => crypto.createHash('sha256').update(passwordHash).digest('base64url').slice(0, 16)

export const createAdminToken = (admin: { id: string; password_hash: string }) =>
  signToken('admin', { sub: admin.id, stamp: passwordStamp(admin.password_hash) }, ADMIN_SESSION_SECONDS)

export function readAdminToken(token?: string | null): { id: string; stamp: string } | null {
  const claims = verifyToken('admin', token)
  return typeof claims?.sub === 'string' && typeof claims.stamp === 'string' ? { id: claims.sub, stamp: claims.stamp } : null
}
