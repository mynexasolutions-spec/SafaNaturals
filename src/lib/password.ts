import crypto from 'crypto'

const COST = { N: 32768, r: 8, p: 1 }
const MAX_MEMORY = 128 * 1024 * 1024

function derive(password: string, salt: Buffer, cost: typeof COST, length: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password.normalize('NFKC'), salt, length, { ...cost, maxmem: MAX_MEMORY }, (error, key) =>
      error ? reject(error) : resolve(key)
    )
  })
}

/** "scrypt$N$r$p$salt$hash". Only this value is stored, never the password. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16)
  const key = await derive(password, salt, COST, 64)
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64url'), key.toString('base64url')].join('$')
}

export async function verifyPassword(password: string, stored?: string | null): Promise<boolean> {
  const [scheme, N, r, p, salt, hash] = (stored || '').split('$')
  if (scheme !== 'scrypt' || !salt || !hash) return false
  try {
    const expected = Buffer.from(hash, 'base64url')
    const key = await derive(password, Buffer.from(salt, 'base64url'), { N: Number(N), r: Number(r), p: Number(p) }, expected.length)
    return crypto.timingSafeEqual(key, expected)
  } catch {
    return false
  }
}
