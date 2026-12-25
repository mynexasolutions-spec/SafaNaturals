'use client'

import { MIN_PASSWORD_LENGTH } from '@/lib/authConfig'
import { useSite, useT } from '@/contexts/SiteContext'
import { Suspense, useState, useTransition } from 'react'
import { resetPasswordWithToken } from '@/actions/auth'
import { Lock, ShieldCheck, AlertCircle, Key, Loader2 } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

function ResetPasswordForm() {
  const tx = useT()
  const { brand } = useSite()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  if (!token) {
    return (
      <div className="bg-white rounded-[5px] shadow-[0_4px_24px_rgba(11,61,11,0.06)] border border-line p-5 sm:p-7 text-center space-y-3.5">
        <div className="w-12 h-12 bg-red-50 text-red-700 border border-red-200 rounded-[5px] flex items-center justify-center mx-auto shadow-2xs">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-lg sm:text-xl font-bold text-forest">
          {tx('Invalid Password Reset Link')}
        </h1>
        <p className="text-base text-muted">
          {tx('No security token was detected in your link. The link might be malformed or expired.')}
        </p>
        <div className="pt-2">
          <Link
            href="/forgot-password"
            className="inline-flex items-center justify-center gap-2 py-3 px-5 bg-leaf hover:bg-forest text-white font-bold text-xs sm:text-sm rounded-[5px] shadow-sm transition-all cursor-pointer active:scale-[0.98]"
          >
            <span>{tx('Request a New Reset Link')}</span>
          </Link>
        </div>
      </div>
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`)
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify.')
      return
    }

    startTransition(async () => {
      const formData = new FormData()
      formData.append('token', token)
      formData.append('password', password)
      formData.append('confirm_password', confirmPassword)

      const res = await resetPasswordWithToken({}, formData)
      if (res?.error) {
        setError(res.error)
      }
    })
  }

  return (
    <div className="bg-white rounded-[5px] shadow-[0_4px_24px_rgba(11,61,11,0.06)] border border-line p-5 sm:p-7 lg:p-8">
      {/* ── Brand Header (Slightly Increased Typography) ── */}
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
          {tx('Set a New Password')}
        </h1>
        <p className="text-base text-muted mt-1 leading-relaxed max-w-sm mx-auto">
          {tx('Please enter your new password below to regain access to your account.')}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-[5px] bg-[#FFF5F5] border border-[#FEB2B2] text-red-700 text-xs sm:text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
          <span className="leading-snug">{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="new-password" className="block text-xs sm:text-sm font-bold text-forest uppercase tracking-wider mb-1.5">
            {tx('New Password')} <span className="text-muted font-normal lowercase">{tx('(min 8 chars)')}</span>
          </label>
          <div className="relative">
            <input
              id="new-password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoFocus
              className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-[5px] border border-line bg-page text-forest placeholder:text-muted focus:bg-white focus:outline-none focus:ring-1 focus:ring-leaf focus:border-leaf text-sm sm:text-base transition-all"
            />
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted pointer-events-none" />
          </div>
        </div>

        <div>
          <label htmlFor="confirm-password" className="block text-xs sm:text-sm font-bold text-forest uppercase tracking-wider mb-1.5">
            {tx('Confirm New Password')}
          </label>
          <div className="relative">
            <input
              id="confirm-password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-[5px] border border-line bg-page text-forest placeholder:text-muted focus:bg-white focus:outline-none focus:ring-1 focus:ring-leaf focus:border-leaf text-sm sm:text-base transition-all"
            />
            <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted pointer-events-none" />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-3 sm:py-3.5 px-4 bg-leaf hover:bg-forest text-white font-bold rounded-[5px] shadow-sm hover:shadow-md transition-all text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98] mt-2.5"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4.5 h-4.5 animate-spin text-white" />
              <span>{tx('Updating Password...')}</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4.5 h-4.5" />
              <span>{tx('Update Password & Enter')}</span>
            </>
          )}
        </button>

        <div className="text-center pt-3 border-t border-line mt-3.5">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-muted hover:text-gold-text transition-colors"
          >
            <span>{tx('Cancel & Back to Sign In')}</span>
          </Link>
        </div>
      </form>
    </div>
  )
}

export default function ResetPasswordPage() {
  const tx = useT()
  return (
    <Suspense fallback={<div className="p-6 text-center text-xs text-muted">{tx('Loading password reset screen...')}</div>}>
      <ResetPasswordForm />
    </Suspense>
  )
}
