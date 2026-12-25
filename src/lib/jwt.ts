import crypto from 'crypto'

/**
 * Minimal HS256 JSON Web Tokens for our own login sessions.
 * `aud` keeps the two kinds apart, so a customer token can never open the admin panel.
 */
export type TokenAudience = 'customer' | 'admin' | 'preview'

function secret(): string {
  const value = process.env.AUTH_SECRET?.trim()
  // Never fall back to a value that lives in the code: anyone who can read it could sign in as admin
  if (!value || value.length < 32) throw new Error('AUTH_SECRET is missing or shorter than 32 characters.')
  return value
}

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
const sign = (data: string) => crypto.createHmac('sha256', secret()).update(data).digest()

export function signToken(audience: TokenAudience, claims: Record<string, unknown>, maxAgeSeconds: number): string {
  const now = Math.floor(Date.now() / 1000)
  const data = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ ...claims, aud: audience, iat: now, exp: now + maxAgeSeconds })}`
  return `${data}.${sign(data).toString('base64url')}`
}

/** The claims, or null when the token is missing, altered, expired or meant for something else. */
export function verifyToken(audience: TokenAudience, token?: string | null): Record<string, unknown> | null {
  if (!token) return null
  try {
    const [header, payload, signature, extra] = token.split('.')
    if (!header || !payload || !signature || extra !== undefined) return null

    const given = Buffer.from(signature, 'base64url')
    const expected = sign(`${header}.${payload}`)
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null

    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (claims?.aud !== audience) return null
    if (typeof claims.exp !== 'number' || claims.exp <= Date.now() / 1000) return null
    return claims
  } catch {
    return null
  }
}
