'use server'

import { SITE_URL } from '@/lib/seo'
import { createAdminClient } from '@/lib/supabase/admin'
import { isSupabaseConfigured, NOT_LIVE_YET } from '@/lib/supabase/config'
import { hashPassword, verifyPassword } from '@/lib/password'
import { setUserSession, clearUserSession } from '@/lib/userAuth'
import { getCurrentAdmin, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, createAdminToken } from '@/lib/adminSession'
import { clearLoginFailures, loginBlocked, OTP_LIMIT, recordLoginFailure, SIGNUP_LIMIT, tooManyRequests } from '@/lib/loginLimit'
import { EMAIL_OTP_ENABLED, MIN_PASSWORD_LENGTH } from '@/lib/authConfig'
import { sendSignupOtpEmail, sendLoginOtpEmail, sendPasswordResetEmail } from '@/lib/brevo'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import crypto from 'crypto'

export type AuthResult = {
  error?: string
  success?: boolean
  /** Seconds until another OTP may be requested */
  retryAfter?: number
}

// -------------------------------------------------------------
// Cart Helper: Merge Guest Cart upon Login / Signup
// -------------------------------------------------------------
async function mergeGuestCart(userId: string) {
  const cookieStore = await cookies()
  const guestCartCookie = cookieStore.get('guest_cart')
  if (!guestCartCookie) return

  try {
    const guestCart = JSON.parse(guestCartCookie.value) as { variant_id: string; quantity: number }[]
    if (!guestCart || guestCart.length === 0) return

    const adminClient = createAdminClient()

    for (const item of guestCart) {
      const { data: existing } = await adminClient
        .from('cart_items')
        .select('id, quantity')
        .eq('user_id', userId)
        .eq('variant_id', item.variant_id)
        .maybeSingle()

      if (existing) {
        await adminClient
          .from('cart_items')
          .update({ quantity: existing.quantity + item.quantity })
          .eq('id', existing.id)
      } else {
        await adminClient
          .from('cart_items')
          .insert([{ user_id: userId, variant_id: item.variant_id, quantity: item.quantity }])
      }
    }

    // Clear the guest cart cookie
    cookieStore.delete('guest_cart')
  } catch (err) {
    console.error('Failed to merge guest cart:', err)
  }
}

// -------------------------------------------------------------
// OTP / Link Helpers
// -------------------------------------------------------------
const OTP_TTL_MS = 10 * 60 * 1000 // OTP valid for 10 minutes
const OTP_RESEND_COOLDOWN_SEC = 60 // resend allowed 60s after the last send
const OTP_MAX_ATTEMPTS = 5
const TOO_MANY_ATTEMPTS = 'Too many failed attempts. Please wait 15 minutes and try again.'
const OTP_OFF: AuthResult = { error: 'Email codes are not available yet. Please use your password.' }

function generateOtp() {
  return crypto.randomInt(100000, 1000000).toString()
}

/**
 * Counts the attempt before the code is compared. Only one of several requests sent at the same moment gets
 * through, so guessing in parallel cannot get around the limit.
 */
async function countOtpAttempt(table: 'auth_signup_otps' | 'auth_login_otps', record: { id: string; attempts: number }) {
  const { data } = await createAdminClient()
    .from(table)
    .update({ attempts: record.attempts + 1 })
    .eq('id', record.id)
    .eq('attempts', record.attempts)
    .select('id')
  return Boolean(data?.length)
}

function resendWaitSeconds(createdAt?: string | null) {
  if (!createdAt) return 0
  const elapsed = Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000)
  return Math.max(0, OTP_RESEND_COOLDOWN_SEC - elapsed)
}

function safeRedirectPath(path: string | null | undefined) {
  return path && /^\/(?![/\\])/.test(path) ? path : '/'
}

function getSiteUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '')
  if (fromEnv) return fromEnv
  return SITE_URL
}

async function findAccountByEmail(email: string) {
  const adminClient = createAdminClient()
  const { data: userRecord } = await adminClient
    .from('users')
    .select('id, full_name, email, role, is_active')
    .eq('email', email)
    .maybeSingle()
  if (userRecord) return userRecord

  const { data: profileRecord } = await adminClient
    .from('profiles')
    .select('id, full_name, email, role, is_active')
    .eq('email', email)
    .maybeSingle()
  return profileRecord
}

// =============================================================
// 2. DIRECT DATABASE LOGIN (Email + Password against DB Table)
// =============================================================
export async function customerPasswordLogin(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  if (!isSupabaseConfigured) return { error: NOT_LIVE_YET.account }

  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const password = formData.get('password') as string
  const redirectTo = safeRedirectPath(formData.get('redirectTo') as string)

  if (!email || !password) {
    return { error: 'Email and password are required.' }
  }

  if (await loginBlocked('customer', email)) return { error: TOO_MANY_ATTEMPTS }

  const { data: user, error } = await createAdminClient()
    .from('users')
    .select('id, full_name, email, phone, password_hash, role, is_active')
    .eq('email', email)
    .maybeSingle()

  if (error) {
    console.error('Customer login failed:', error.message)
    return { error: 'We could not sign you in right now. Please try again.' }
  }

  // One message for every case, so nobody can find out which emails have an account
  if (!user || user.role !== 'customer' || !(await verifyPassword(password, user.password_hash))) {
    await recordLoginFailure('customer', email)
    return { error: 'Incorrect email or password.' }
  }

  if (user.is_active === false) {
    return { error: 'This account has been deactivated. Please contact support.' }
  }

  await clearLoginFailures('customer', email)
  await setUserSession(user)
  await mergeGuestCart(user.id)

  revalidatePath('/', 'layout')
  redirect(redirectTo)
}

// =============================================================
// 2b. SIGN UP WITH NAME, EMAIL AND PASSWORD
//     Used until email codes are switched on (see lib/authConfig.ts)
// =============================================================
export async function customerSignup(_prevState: AuthResult, formData: FormData): Promise<AuthResult> {
  if (!isSupabaseConfigured) return { error: NOT_LIVE_YET.account }
  if (EMAIL_OTP_ENABLED) return { error: 'Please verify your email address to create an account.' }

  const fullName = ((formData.get('full_name') as string) || '').trim().slice(0, 120)
  const email = ((formData.get('email') as string) || '').trim().toLowerCase()
  const password = (formData.get('password') as string) || ''
  const redirectTo = safeRedirectPath(formData.get('redirectTo') as string)

  if (fullName.length < 2) return { error: 'Please enter your full name (at least 2 characters).' }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Please enter a valid email address.' }
  if (password.length < MIN_PASSWORD_LENGTH || password.length > 200) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` }
  }

  const taken = { error: 'An account with this email already exists. Please sign in.' }
  if (email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) return taken
  if (await tooManyRequests(SIGNUP_LIMIT)) return { error: 'Too many requests from your network. Please try again in an hour.' }

  const adminClient = createAdminClient()
  const row = { full_name: fullName, email, password_hash: await hashPassword(password), role: 'customer', phone: '', is_active: true }
  const { data: user, error } = await adminClient.from('users').insert(row).select('id').single()
  if (error || !user) {
    if (error?.code === '23505') return taken
    console.error('Customer signup failed:', error?.message)
    return { error: 'Could not create your account. Please try again.' }
  }

  // `profiles` holds the public details (names on reviews, customer list); the password stays in `users`
  await adminClient.from('profiles').upsert({ id: user.id, full_name: fullName, email, role: 'customer', phone: '', is_active: true })

  await setUserSession({ id: user.id, email, full_name: fullName, role: 'customer' })
  await mergeGuestCart(user.id)

  revalidatePath('/', 'layout')
  redirect(redirectTo)
}

// =============================================================
// 3. SIGN UP FLOW WITH EMAIL OTP (Brevo)
//    OTP valid 10 min · resend allowed after 60 sec
// =============================================================
export async function requestSignupOtp(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  if (!EMAIL_OTP_ENABLED) return OTP_OFF
  if (!isSupabaseConfigured) return { error: NOT_LIVE_YET.account }

  const fullName = (formData.get('full_name') as string)?.trim()
  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const password = formData.get('password') as string

  if (!fullName || !email || !password) {
    return { error: 'Full name, email and password are all required.' }
  }

  if (fullName.length < 2) {
    return { error: 'Please enter a valid full name (at least 2 characters).' }
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { error: 'Please provide a valid email address.' }
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` }
  }

  const adminClient = createAdminClient()

  // Account already exists?
  if (email === process.env.ADMIN_EMAIL?.trim().toLowerCase() || (await findAccountByEmail(email))) {
    return { error: 'An account with this email already exists. Please sign in.' }
  }

  // 60-second resend cooldown
  const { data: lastOtp } = await adminClient
    .from('auth_signup_otps')
    .select('created_at')
    .eq('email', email)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const wait = resendWaitSeconds(lastOtp?.created_at)
  if (wait > 0) {
    return { error: `Please wait ${wait}s before requesting a new code.`, retryAfter: wait }
  }

  if (await tooManyRequests(OTP_LIMIT)) return { error: 'Too many requests from your network. Please try again in an hour.' }

  const otpCode = generateOtp()
  const passwordHash = await hashPassword(password)
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString()

  await adminClient.from('auth_signup_otps').delete().eq('email', email)

  const { error: insertError } = await adminClient.from('auth_signup_otps').insert([
    {
      email,
      full_name: fullName,
      encrypted_password: passwordHash,
      otp_code: otpCode,
      expires_at: expiresAt,
      verified: false,
    },
  ])

  if (insertError) {
    console.error('Failed to store signup OTP:', insertError)
    return { error: 'Could not start verification. Please try again.' }
  }

  const emailRes = await sendSignupOtpEmail({ email, name: fullName, otp: otpCode })

  if (!emailRes.success && !emailRes.simulated) {
    await adminClient.from('auth_signup_otps').delete().eq('email', email)
    return { error: emailRes.error || 'Failed to send verification email. Please check your address.' }
  }

  return { success: true, retryAfter: OTP_RESEND_COOLDOWN_SEC }
}

export async function verifySignupOtp(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  if (!EMAIL_OTP_ENABLED) return OTP_OFF
  if (!isSupabaseConfigured) return { error: NOT_LIVE_YET.account }

  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const token = (formData.get('token') as string)?.trim()
  const redirectTo = safeRedirectPath(formData.get('redirectTo') as string)

  if (!email || !token) {
    return { error: 'Email and 6-digit verification code are required.' }
  }

  const adminClient = createAdminClient()

  const { data: record, error: fetchError } = await adminClient
    .from('auth_signup_otps')
    .select('*')
    .eq('email', email)
    .eq('verified', false)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (fetchError || !record) {
    return { error: 'No pending registration found. Please request a new verification code.' }
  }

  if ((record.attempts || 0) >= OTP_MAX_ATTEMPTS) {
    return { error: 'Too many incorrect attempts. Please request a new code.' }
  }

  if (new Date(record.expires_at) < new Date()) {
    return { error: 'Verification code has expired. Please request a new code.' }
  }

  if (!(await countOtpAttempt('auth_signup_otps', record))) return { error: 'Please try again.' }
  if (record.otp_code !== token) {
    return { error: 'Invalid verification code. Please enter the 6-digit code sent to your email.' }
  }

  // Guard against a parallel signup having created the account meanwhile
  if (await findAccountByEmail(record.email)) {
    await adminClient.from('auth_signup_otps').delete().eq('id', record.id)
    return { error: 'An account with this email already exists. Please sign in.' }
  }

  const userId = crypto.randomUUID()
  const passwordHash = record.encrypted_password

  const { error: userInsertError } = await adminClient.from('users').insert([
    {
      id: userId,
      full_name: record.full_name,
      email: record.email,
      password_hash: passwordHash,
      role: 'customer',
      phone: '',
      is_active: true,
    },
  ])

  if (userInsertError) {
    console.error('Failed to create user after OTP verification:', userInsertError)
    return { error: 'Could not create your account. Please try again.' }
  }

  await adminClient.from('profiles').upsert([
    {
      id: userId,
      full_name: record.full_name,
      email: record.email,
      role: 'customer',
      phone: '',
      is_active: true,
    },
  ])

  await adminClient.from('auth_signup_otps').delete().eq('id', record.id)

  await setUserSession({
    id: userId,
    email: record.email,
    full_name: record.full_name,
    role: 'customer',
  })
  await mergeGuestCart(userId)

  revalidatePath('/', 'layout')
  redirect(redirectTo)
}

// =============================================================
// 3b. LOGIN WITH EMAIL OTP (existing accounts only)
//     OTP valid 10 min · resend allowed after 60 sec
// =============================================================
export async function requestLoginOtp(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  if (!EMAIL_OTP_ENABLED) return OTP_OFF
  if (!isSupabaseConfigured) return { error: NOT_LIVE_YET.account }

  const email = (formData.get('email') as string)?.trim().toLowerCase()

  if (!email) {
    return { error: 'Please enter your registered email address.' }
  }

  const account = await findAccountByEmail(email)

  if (!account) {
    return { error: 'No account found with this email. Please create an account first.' }
  }

  if (account.is_active === false) {
    return { error: 'This account has been deactivated. Please contact support.' }
  }

  const adminClient = createAdminClient()

  const { data: lastOtp } = await adminClient
    .from('auth_login_otps')
    .select('created_at')
    .eq('email', email)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const wait = resendWaitSeconds(lastOtp?.created_at)
  if (wait > 0) {
    return { error: `Please wait ${wait}s before requesting a new code.`, retryAfter: wait }
  }

  if (await tooManyRequests(OTP_LIMIT)) return { error: 'Too many requests from your network. Please try again in an hour.' }

  const otpCode = generateOtp()
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString()

  await adminClient.from('auth_login_otps').delete().eq('email', email)

  const { error: insertError } = await adminClient.from('auth_login_otps').insert([
    { email, otp_code: otpCode, expires_at: expiresAt },
  ])

  if (insertError) {
    console.error('Failed to store login OTP:', insertError)
    return { error: 'Could not send a login code. Please try again.' }
  }

  const emailRes = await sendLoginOtpEmail({
    email,
    name: account.full_name || 'Customer',
    otp: otpCode,
  })

  if (!emailRes.success && !emailRes.simulated) {
    await adminClient.from('auth_login_otps').delete().eq('email', email)
    return { error: emailRes.error || 'Failed to send login code. Please try again.' }
  }

  return { success: true, retryAfter: OTP_RESEND_COOLDOWN_SEC }
}

export async function verifyLoginOtp(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  if (!EMAIL_OTP_ENABLED) return OTP_OFF
  if (!isSupabaseConfigured) return { error: NOT_LIVE_YET.account }

  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const token = (formData.get('token') as string)?.trim()
  const redirectTo = safeRedirectPath(formData.get('redirectTo') as string)

  if (!email || !token) {
    return { error: 'Email and 6-digit login code are required.' }
  }

  const adminClient = createAdminClient()

  const { data: record } = await adminClient
    .from('auth_login_otps')
    .select('*')
    .eq('email', email)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!record) {
    return { error: 'No login code found. Please request a new code.' }
  }

  if ((record.attempts || 0) >= OTP_MAX_ATTEMPTS) {
    return { error: 'Too many incorrect attempts. Please request a new code.' }
  }

  if (new Date(record.expires_at) < new Date()) {
    return { error: 'Login code has expired. Please request a new code.' }
  }

  if (!(await countOtpAttempt('auth_login_otps', record))) return { error: 'Please try again.' }
  if (record.otp_code !== token) {
    return { error: 'Invalid login code. Please enter the 6-digit code sent to your email.' }
  }

  const account = await findAccountByEmail(email)

  if (!account) {
    return { error: 'No account found with this email. Please create an account first.' }
  }

  if (account.is_active === false) {
    return { error: 'This account has been deactivated. Please contact support.' }
  }

  // One-time use
  await adminClient.from('auth_login_otps').delete().eq('id', record.id)

  await setUserSession({
    id: account.id,
    email: account.email,
    full_name: account.full_name || 'Customer',
    role: account.role || 'customer',
  })
  await mergeGuestCart(account.id)

  revalidatePath('/', 'layout')
  redirect(redirectTo)
}

// =============================================================
// 4. FORGOT & RESET PASSWORD (Direct DB Table)
// =============================================================
export async function requestPasswordReset(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  if (!isSupabaseConfigured) return { error: NOT_LIVE_YET.account }

  const email = (formData.get('email') as string)?.trim().toLowerCase()

  if (!email) {
    return { error: 'Please provide your account email address.' }
  }

  const adminClient = createAdminClient()

  // Verify account exists in users or profiles
  let profile: any = null
  const { data: u } = await adminClient.from('users').select('id, full_name, email').eq('email', email).maybeSingle()
  if (u) {
    profile = u
  } else {
    const { data: p } = await adminClient.from('profiles').select('id, full_name, email').eq('email', email).maybeSingle()
    profile = p
  }

  if (!profile) {
    return { error: 'No account registered with this email address.' }
  }

  // Generate 64-char crypto token
  const resetToken = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()

  await adminClient.from('password_reset_tokens').delete().eq('email', email)
  await adminClient.from('password_reset_tokens').insert([
    {
      email,
      token: resetToken,
      used: false,
      expires_at: expiresAt,
    },
  ])

  const resetUrl = `${getSiteUrl()}/reset-password?token=${resetToken}`

  const emailRes = await sendPasswordResetEmail({
    email,
    name: profile.full_name,
    resetUrl,
  })

  if (!emailRes.success && !emailRes.simulated) {
    return { error: emailRes.error || 'Failed to send password reset email.' }
  }

  return { success: true }
}

export async function resetPasswordWithToken(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  if (!isSupabaseConfigured) return { error: NOT_LIVE_YET.account }

  const token = (formData.get('token') as string)?.trim()
  const password = formData.get('password') as string
  const confirmPassword = formData.get('confirm_password') as string

  if (!token) {
    return { error: 'Invalid or missing password reset token.' }
  }

  if (!password || !confirmPassword) {
    return { error: 'Please enter and confirm your new password.' }
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` }
  }

  if (password !== confirmPassword) {
    return { error: 'Passwords do not match. Please verify and try again.' }
  }

  const adminClient = createAdminClient()

  // Validate token
  const { data: tokenRecord } = await adminClient
    .from('password_reset_tokens')
    .select('*')
    .eq('token', token)
    .eq('used', false)
    .maybeSingle()

  if (!tokenRecord) {
    return { error: 'This password reset link is invalid or has already been used.' }
  }

  if (new Date(tokenRecord.expires_at) < new Date()) {
    return { error: 'This password reset link has expired. Please request a new one.' }
  }

  const newHash = await hashPassword(password)

  // Update the password
  await adminClient.from('users').update({ password_hash: newHash }).eq('email', tokenRecord.email)

  // Mark token used
  await adminClient.from('password_reset_tokens').update({ used: true }).eq('id', tokenRecord.id)

  // Fetch updated user to auto login
  const { data: user } = await adminClient.from('users').select('*').eq('email', tokenRecord.email).maybeSingle()

  if (user) {
    await setUserSession({
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
    })
  }

  revalidatePath('/', 'layout')
  redirect('/account')
}

// =============================================================
// 5. ADMIN LOGIN & LOGOUT
// =============================================================
export async function adminLogin(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'Email and password are required' }
  }

  if (!isSupabaseConfigured) return { error: 'The database is not connected yet.' }
  if (await loginBlocked('admin', email)) return { error: TOO_MANY_ATTEMPTS }

  await ensureFirstAdmin()

  const { data: admin, error } = await createAdminClient()
    .from('users')
    .select('id, password_hash, is_active')
    .eq('email', email)
    .eq('role', 'admin')
    .maybeSingle()

  if (error) {
    console.error('Admin login failed:', error.message)
    return { error: 'Could not reach the database. Please try again.' }
  }

  if (!admin || admin.is_active === false || !(await verifyPassword(password, admin.password_hash))) {
    await recordLoginFailure('admin', email)
    return { error: 'Invalid admin email or password' }
  }

  await clearLoginFailures('admin', email)
  await setAdminCookie(admin)
  revalidatePath('/admin', 'layout')
  redirect('/admin')
}

async function setAdminCookie(admin: { id: string; password_hash: string }) {
  ;(await cookies()).set(ADMIN_COOKIE, createAdminToken(admin), {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: ADMIN_SESSION_SECONDS,
  })
}

/**
 * ADMIN_EMAIL and ADMIN_PASSWORD are used once, to create the first admin account. From then on only the
 * hash in the database counts, and the password is changed in Admin > My Account.
 */
async function ensureFirstAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) return

  const adminClient = createAdminClient()
  const { data, error } = await adminClient.from('users').select('id').eq('role', 'admin').limit(1)
  if (error || data.length > 0) return

  const { error: insertError } = await adminClient
    .from('users')
    .insert({ full_name: 'Admin', email, password_hash: await hashPassword(password), role: 'admin', is_active: true })
  if (insertError) console.error('Could not create the first admin account:', insertError.message)
}

export async function changeAdminPassword(_prevState: AuthResult, formData: FormData): Promise<AuthResult> {
  const admin = await getCurrentAdmin()
  if (!admin) return { error: UNAUTHORIZED_ERROR }

  const current = (formData.get('current_password') as string) || ''
  const next = (formData.get('new_password') as string) || ''
  if (next.length < 10 || next.length > 200) return { error: 'The new password must be at least 10 characters long.' }
  if (next !== formData.get('confirm_password')) return { error: 'The new passwords do not match.' }
  if (await loginBlocked('admin', admin.email)) return { error: TOO_MANY_ATTEMPTS }
  if (!(await verifyPassword(current, admin.password_hash))) {
    await recordLoginFailure('admin', admin.email)
    return { error: 'Your current password is not correct.' }
  }

  const password_hash = await hashPassword(next)
  const { error } = await createAdminClient()
    .from('users')
    .update({ password_hash, updated_at: new Date().toISOString() })
    .eq('id', admin.id)
  if (error) return { error: error.message }

  // Every other device is signed out; this one gets a fresh session
  await setAdminCookie({ id: admin.id, password_hash })
  return { success: true }
}

export async function logout() {
  await clearUserSession()
  revalidatePath('/', 'layout')
  redirect('/login')
}

export async function adminLogout() {
  ;(await cookies()).delete(ADMIN_COOKIE)
  revalidatePath('/admin', 'layout')
  redirect('/admin/login')
}
