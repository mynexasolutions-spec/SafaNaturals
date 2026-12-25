'use client'

import { useSite, useT } from '@/contexts/SiteContext'
import { Suspense, useEffect, useState, useTransition } from 'react'
import {
  customerPasswordLogin,
  customerSignup,
  requestSignupOtp,
  verifySignupOtp,
  requestLoginOtp,
  verifyLoginOtp,
} from '@/actions/auth'
import {
  UserPlus,
  Mail,
  Lock,
  User,
  ShieldCheck,
  Loader2,
  KeyRound,
  RefreshCw,
} from 'lucide-react'
import { EMAIL_OTP_ENABLED, MIN_PASSWORD_LENGTH } from '@/lib/authConfig'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

const INPUT_CLASS =
  'w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-[5px] border border-line bg-page text-forest text-sm sm:text-base placeholder:text-muted focus:bg-white focus:outline-none focus:ring-1 focus:ring-leaf focus:border-leaf transition-all'
const LABEL_CLASS = 'block text-xs sm:text-sm font-bold text-forest uppercase tracking-wider mb-1.5'
const SUBMIT_CLASS =
  'w-full py-3 sm:py-3.5 px-4 bg-leaf hover:bg-forest text-white font-bold rounded-[5px] shadow-sm hover:shadow-md transition-all text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98] mt-2.5'

// Resend cooldown: call `setSeconds(n)` after each OTP send to start the countdown.
function useCountdown() {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (seconds <= 0) return
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [seconds])

  return [seconds, setSeconds] as const
}

function OtpStep({
  email,
  purpose,
  code,
  onCodeChange,
  seconds,
  isPending,
  onResend,
  onBack,
  onSubmit,
}: {
  email: string
  purpose: 'signup' | 'login'
  code: string
  onCodeChange: (v: string) => void
  seconds: number
  isPending: boolean
  onResend: () => void
  onBack: () => void
  onSubmit: (e: React.FormEvent) => void
}) {
  const tx = useT()
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="text-base p-3.5 rounded-[5px] bg-page border border-line text-muted leading-relaxed">
        {tx('We sent a 6-digit code to')} <strong className="text-forest break-all">{email}</strong>{tx('. It is valid for')}{' '}
        <strong>{tx('10 minutes')}</strong>{tx('. Check your Spam folder if you do not see it.')}
      </div>

      <div>
        <label htmlFor="otp-code" className={LABEL_CLASS}>
          {purpose === 'signup' ? tx('Verification Code') : tx('Login Code')}
        </label>
        <div className="relative">
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={6}
            pattern="[0-9]{6}"
            autoFocus
            value={code}
            onChange={(e) => onCodeChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="······"
            className={`${INPUT_CLASS} text-center tracking-[0.6em] font-mono font-bold text-lg sm:text-xl pl-4`}
          />
        </div>
      </div>

      <button type="submit" disabled={isPending || code.length !== 6} className={SUBMIT_CLASS}>
        {isPending ? (
          <>
            <Loader2 className="w-4.5 h-4.5 animate-spin text-white" />
            <span>{tx('Verifying...')}</span>
          </>
        ) : (
          <>
            <ShieldCheck className="w-4.5 h-4.5" />
            <span>{purpose === 'signup' ? tx('Verify & Create Account') : tx('Verify & Sign In')}</span>
          </>
        )}
      </button>

      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-muted hover:text-gold-text transition-colors cursor-pointer"
        >
          <span>{tx('Change email')}</span>
        </button>

        <button
          type="button"
          onClick={onResend}
          disabled={isPending || seconds > 0}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gold-text hover:text-gold-text transition-colors cursor-pointer disabled:text-muted disabled:cursor-not-allowed"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{seconds > 0 ? `${tx('Resend code in')} ${seconds}s` : tx('Resend code')}</span>
        </button>
      </div>
    </form>
  )
}

function LoginForm() {
  const tx = useT()
  const { brand } = useSite()
  const searchParams = useSearchParams()
  const nextParam = searchParams.get('next') || searchParams.get('redirect') || '/account'

  const [mode, setMode] = useState<'signin' | 'signup'>('signin')

  // Sign in states
  const [method, setMethod] = useState<'password' | 'otp'>('password')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginOtpSent, setLoginOtpSent] = useState(false)
  const [loginCode, setLoginCode] = useState('')

  // Sign up states
  const [fullName, setFullName] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [signupOtpSent, setSignupOtpSent] = useState(false)
  const [signupCode, setSignupCode] = useState('')

  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isPending, startTransition] = useTransition()
  const [seconds, setSeconds] = useCountdown()

  const resetFeedback = () => {
    setError('')
    setSuccessMessage('')
  }

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next)
    resetFeedback()
  }

  const switchMethod = (next: 'password' | 'otp') => {
    setMethod(next)
    setLoginOtpSent(false)
    setLoginCode('')
    setSeconds(0)
    resetFeedback()
  }

  // 1. Email + password login
  const handlePasswordLogin = (e: React.FormEvent) => {
    e.preventDefault()
    resetFeedback()
    startTransition(async () => {
      const formData = new FormData()
      formData.append('email', loginEmail)
      formData.append('password', loginPassword)
      formData.append('redirectTo', nextParam)
      const res = await customerPasswordLogin({}, formData)
      if (res?.error) setError(res.error)
    })
  }

  // 2. Login with email OTP — send / resend
  const sendLoginCode = (e?: React.FormEvent) => {
    e?.preventDefault()
    resetFeedback()
    startTransition(async () => {
      const formData = new FormData()
      formData.append('email', loginEmail)
      const res = await requestLoginOtp({}, formData)
      if (res?.retryAfter) setSeconds(res.retryAfter)
      if (res?.error) {
        setError(res.error)
        // Cooldown error while a code already exists: still let the user enter it
        if (res.retryAfter) setLoginOtpSent(true)
        return
      }
      setLoginOtpSent(true)
      setLoginCode('')
      setSuccessMessage(tx('Login code sent to your email.'))
    })
  }

  const handleLoginOtpVerify = (e: React.FormEvent) => {
    e.preventDefault()
    resetFeedback()
    startTransition(async () => {
      const formData = new FormData()
      formData.append('email', loginEmail)
      formData.append('token', loginCode)
      formData.append('redirectTo', nextParam)
      const res = await verifyLoginOtp({}, formData)
      if (res?.error) setError(res.error)
    })
  }

  // 3. Signup. The email code step runs when NEXT_PUBLIC_EMAIL_OTP is switched on.
  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault()
    if (EMAIL_OTP_ENABLED) return sendSignupCode()
    resetFeedback()
    startTransition(async () => {
      const formData = new FormData()
      formData.append('full_name', fullName)
      formData.append('email', signupEmail)
      formData.append('password', signupPassword)
      formData.append('redirectTo', nextParam)
      const res = await customerSignup({}, formData)
      if (res?.error) setError(res.error)
    })
  }

  // Signup with email OTP — send / resend
  const sendSignupCode = (e?: React.FormEvent) => {
    e?.preventDefault()
    resetFeedback()
    startTransition(async () => {
      const formData = new FormData()
      formData.append('full_name', fullName)
      formData.append('email', signupEmail)
      formData.append('password', signupPassword)
      const res = await requestSignupOtp({}, formData)
      if (res?.retryAfter) setSeconds(res.retryAfter)
      if (res?.error) {
        setError(res.error)
        if (res.retryAfter) setSignupOtpSent(true)
        return
      }
      setSignupOtpSent(true)
      setSignupCode('')
      setSuccessMessage(tx('Verification code sent to your email.'))
    })
  }

  const handleSignupOtpVerify = (e: React.FormEvent) => {
    e.preventDefault()
    resetFeedback()
    startTransition(async () => {
      const formData = new FormData()
      formData.append('email', signupEmail)
      formData.append('token', signupCode)
      formData.append('redirectTo', nextParam)
      const res = await verifySignupOtp({}, formData)
      if (res?.error) setError(res.error)
    })
  }

  const heading =
    mode === 'signup'
      ? signupOtpSent
        ? tx('Verify Your Email')
        : tx('Create New Account')
      : method === 'otp'
        ? tx('Sign In with Email OTP')
        : tx('Sign In to Your Account')

  const subheading =
    mode === 'signup'
      ? signupOtpSent
        ? tx('Enter the 6-digit code we emailed you to finish creating your account.')
        : tx('Join for faster checkout and order tracking.')
      : method === 'otp'
        ? loginOtpSent
          ? tx('Enter the 6-digit code we emailed you.')
          : tx('We will email a one-time code to your registered address.')
        : tx('Access your orders, saved addresses and exclusive offers.')

  return (
    <div className="bg-white rounded-[5px] shadow-[0_4px_24px_rgba(11,61,11,0.06)] border border-line p-5 sm:p-7 lg:p-8">
      {/* ── Brand Header ── */}
      <div className="text-center mb-5 sm:mb-6">
        <Link href="/" className="inline-block mb-4 sm:mb-5">
          <Image
            src={brand.logoImage}
            alt={brand.siteName}
            width={960}
            height={234}
            sizes="(max-width: 1024px) 184px, 16vw"
            className="mx-auto h-auto w-[var(--logo-width-small)]"
            priority
          />
        </Link>

        <h1 className="font-serif text-xl sm:text-2xl lg:text-[26px] font-bold text-forest leading-tight">
          {heading}
        </h1>
        <p className="text-base text-muted mt-1 leading-relaxed max-w-sm mx-auto">{subheading}</p>
      </div>

      {/* ── Mode Switcher Tabs ── */}
      <div className="flex rounded-[5px] bg-page p-1 border border-line mb-5">
        <button
          type="button"
          onClick={() => switchMode('signin')}
          className={`flex-1 py-2 sm:py-2.5 text-xs sm:text-sm font-bold rounded-[5px] transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            mode === 'signin' ? 'bg-leaf text-white shadow-2xs' : 'text-muted hover:text-forest'
          }`}
        >
          <span>{tx('Sign In')}</span>
        </button>
        <button
          type="button"
          onClick={() => switchMode('signup')}
          className={`flex-1 py-2 sm:py-2.5 text-xs sm:text-sm font-bold rounded-[5px] transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            mode === 'signup' ? 'bg-leaf text-white shadow-2xs' : 'text-muted hover:text-forest'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <span>{tx('New Account')}</span>
        </button>
      </div>

      {/* ── Error & Success Alerts ── */}
      {error && (
        <div className="mb-4 p-3 rounded-[5px] bg-[#FFF5F5] border border-[#FEB2B2] text-red-700 text-xs sm:text-sm flex items-start gap-2">
          <span className="font-bold shrink-0">{tx('Error:')}</span>
          <span className="leading-snug">{error}</span>
        </div>
      )}

      {successMessage && !error && (
        <div className="mb-4 p-3 rounded-[5px] bg-leaf-soft border border-leaf-line text-forest-soft text-xs sm:text-sm flex items-center gap-2">
          <span className="font-bold shrink-0">{tx('Success:')}</span>
          <span>{successMessage}</span>
        </div>
      )}

      {/* ── SIGN IN ── */}
      {mode === 'signin' && (
        <>
          {/* Password / OTP method switch */}
          {EMAIL_OTP_ENABLED && !loginOtpSent && (
            <div role="tablist" className="grid grid-cols-2 mb-5 border-b border-line">
              {(
                [
                  { key: 'password', label: tx('Password'), icon: Lock },
                  { key: 'otp', label: tx('Email OTP'), icon: KeyRound },
                ] as const
              ).map(({ key, label, icon: Icon }) => {
                const active = method === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMethod(key)}
                    className={`-mb-px flex items-center justify-center gap-2 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-leaf text-leaf'
                        : 'border-transparent text-muted hover:text-forest hover:border-line'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
          )}

          {method === 'password' && (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className={LABEL_CLASS}>
                  {tx('Email Address')}
                </label>
                <div className="relative">
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={INPUT_CLASS}
                  />
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted pointer-events-none" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs sm:text-sm font-bold text-forest uppercase tracking-wider"
                  >
                    {tx('Password')}
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs sm:text-sm font-bold text-gold-text hover:text-gold-text transition-colors"
                  >
                    {tx('Forgot password?')}
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className={INPUT_CLASS}
                  />
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted pointer-events-none" />
                </div>
              </div>

              <button type="submit" disabled={isPending} className={SUBMIT_CLASS}>
                {isPending ? (
                  <>
                    <Loader2 className="w-4.5 h-4.5 animate-spin text-white" />
                    <span>{tx('Signing In...')}</span>
                  </>
                ) : (
                  <>
                    <span>{tx('Sign In')}</span>
                  </>
                )}
              </button>
            </form>
          )}

          {method === 'otp' && !loginOtpSent && (
            <form onSubmit={sendLoginCode} className="space-y-4">
              <div>
                <label htmlFor="login-otp-email" className={LABEL_CLASS}>
                  {tx('Registered Email')}
                </label>
                <div className="relative">
                  <input
                    id="login-otp-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={INPUT_CLASS}
                  />
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted pointer-events-none" />
                </div>
              </div>

              <button type="submit" disabled={isPending} className={SUBMIT_CLASS}>
                {isPending ? (
                  <>
                    <Loader2 className="w-4.5 h-4.5 animate-spin text-white" />
                    <span>{tx('Sending Code...')}</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4.5 h-4.5" />
                    <span>{tx('Send Login Code')}</span>
                  </>
                )}
              </button>
            </form>
          )}

          {method === 'otp' && loginOtpSent && (
            <OtpStep
              email={loginEmail}
              purpose="login"
              code={loginCode}
              onCodeChange={setLoginCode}
              seconds={seconds}
              isPending={isPending}
              onResend={() => sendLoginCode()}
              onBack={() => switchMethod('otp')}
              onSubmit={handleLoginOtpVerify}
            />
          )}
        </>
      )}

      {/* ── CREATE ACCOUNT ── */}
      {mode === 'signup' && !signupOtpSent && (
        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label htmlFor="signup-name" className={LABEL_CLASS}>
              {tx('Full Name')}
            </label>
            <div className="relative">
              <input
                id="signup-name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={tx('e.g. Ramesh Kumar')}
                className={INPUT_CLASS}
              />
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted pointer-events-none" />
            </div>
          </div>

          <div>
            <label htmlFor="signup-email" className={LABEL_CLASS}>
              {tx('Email Address')}
            </label>
            <div className="relative">
              <input
                id="signup-email"
                type="email"
                required
                autoComplete="email"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                placeholder="ramesh@example.com"
                className={INPUT_CLASS}
              />
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted pointer-events-none" />
            </div>
          </div>

          <div>
            <label htmlFor="signup-password" className={LABEL_CLASS}>
              {tx('Password')} <span className="text-muted font-normal lowercase">{tx('(min 8 chars)')}</span>
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type="password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                placeholder="••••••••"
                className={INPUT_CLASS}
              />
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted pointer-events-none" />
            </div>
          </div>

          <button type="submit" disabled={isPending} className={SUBMIT_CLASS}>
            {isPending ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin text-white" />
                <span>{EMAIL_OTP_ENABLED ? tx('Sending Code...') : tx('Creating Account...')}</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4.5 h-4.5" />
                <span>{EMAIL_OTP_ENABLED ? tx('Send Verification Code') : tx('Create Account')}</span>
              </>
            )}
          </button>
        </form>
      )}

      {mode === 'signup' && signupOtpSent && (
        <OtpStep
          email={signupEmail}
          purpose="signup"
          code={signupCode}
          onCodeChange={setSignupCode}
          seconds={seconds}
          isPending={isPending}
          onResend={() => sendSignupCode()}
          onBack={() => {
            setSignupOtpSent(false)
            setSignupCode('')
            setSeconds(0)
            resetFeedback()
          }}
          onSubmit={handleSignupOtpVerify}
        />
      )}

      {/* ── Trust & Terms Footer ── */}
      <div className="pt-3.5 border-t border-line mt-4 text-center space-y-1">
        <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm text-muted">
          <ShieldCheck className="w-4 h-4 text-forest-soft" />
          <span>{tx('100% Encrypted & Secure Authentication')}</span>
        </div>
        <p className="text-xs text-muted">
          {tx('By continuing, you agree to our Terms of Service & Privacy Policy.')}
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  const tx = useT()
  return (
    <Suspense fallback={<div className="p-6 text-center text-xs text-muted">{tx('Loading login screen...')}</div>}>
      <LoginForm />
    </Suspense>
  )
}
