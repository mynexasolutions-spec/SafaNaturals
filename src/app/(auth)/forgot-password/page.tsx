'use client'

import { useSite, useT } from '@/contexts/SiteContext'
import { useState, useTransition } from 'react'
import { requestPasswordReset } from '@/actions/auth'
import { Mail, Send, CheckCircle2, ShieldAlert, Loader2 } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

export default function ForgotPasswordPage() {
  const tx = useT()
  const { brand } = useSite()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      const formData = new FormData()
      formData.append('email', email)
      const res = await requestPasswordReset({}, formData)
      if (res.error) {
        setError(res.error)
      } else {
        setIsSuccess(true)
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
          {tx('Reset Your Password')}
        </h1>
        <p className="text-base text-muted mt-1 leading-relaxed max-w-sm mx-auto">
          {tx('Enter your registered email address and we will send you a secure password reset link.')}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-[5px] bg-[#FFF5F5] border border-[#FEB2B2] text-red-700 text-xs sm:text-sm flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
          <span className="leading-snug">{error}</span>
        </div>
      )}

      {isSuccess ? (
        <div className="text-center py-2 space-y-3.5">
          <div className="w-12 h-12 bg-leaf-soft text-forest-soft border border-leaf-line rounded-[5px] flex items-center justify-center mx-auto shadow-2xs">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <h2 className="font-serif text-lg sm:text-xl font-bold text-forest">
            {tx('Reset Link Sent!')}
          </h2>

          <div className="p-4 rounded-[5px] bg-page border border-line text-xs sm:text-sm text-muted text-left space-y-2">
            <p>
              {tx('We have sent a secure password reset link to')} <strong className="text-forest">{email}</strong>.
            </p>
            <p className="text-xs text-muted">
              {tx('The link is valid for')} <strong>{tx('15 minutes')}</strong>{tx('. If you do not see it, please check your Spam or Promotions folder.')}
            </p>
          </div>

          <div className="pt-2">
            <Link
              href="/login"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-leaf hover:bg-forest text-white font-bold text-sm sm:text-base rounded-[5px] transition-all cursor-pointer shadow-sm active:scale-[0.98]"
            >
              <span>{tx('Back to Sign In')}</span>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs sm:text-sm font-bold text-forest uppercase tracking-wider mb-1.5">
              {tx('Account Email Address')}
            </label>
            <div className="relative">
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-[5px] border border-line bg-page text-forest placeholder:text-muted focus:bg-white focus:outline-none focus:ring-1 focus:ring-leaf focus:border-leaf text-sm sm:text-base transition-all"
              />
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted pointer-events-none" />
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
                <span>{tx('Sending Reset Link...')}</span>
              </>
            ) : (
              <>
                <Send className="w-4.5 h-4.5" />
                <span>{tx('Send Reset Link')}</span>
              </>
            )}
          </button>

          <div className="text-center pt-3 border-t border-line mt-3.5">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-muted hover:text-gold-text transition-colors"
            >
              <span>{tx('Back to Sign In')}</span>
            </Link>
          </div>
        </form>
      )}
    </div>
  )
}
