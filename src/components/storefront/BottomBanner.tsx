'use client'

import { useState } from 'react'
import { CheckCircle2, Loader2, Mail } from 'lucide-react'
import { subscribeNewsletter } from '@/actions/newsletter'
import { CornerAccentImage } from '@/components/storefront/CornerAccents'
import { HOME_DEFAULTS, type HomeContent } from '@/lib/homeContent'

/** Newsletter sign-up bar at the bottom of the home page. */
export function BottomBanner({ content = HOME_DEFAULTS.newsletter }: { content?: HomeContent['newsletter'] }) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await subscribeNewsletter(email)
      if (res.success) {
        setSuccess(true)
        setEmail('')
      } else {
        setErrorMsg(res.error || 'Subscription failed. Please try again.')
      }
    } catch {
      setErrorMsg('Subscription failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section id="newsletter" className="relative overflow-hidden pb-12 pt-6">
      <div className="relative container-box">
        <CornerAccentImage kind="seeds" width={300} height={353} sizes="190px" className="pointer-events-none absolute -top-5 right-0 z-10 w-24 select-none [mask-image:linear-gradient(to_left,transparent,#000_22%)] sm:w-32 lg:w-40" />
        <div data-reveal="up" className="relative grid gap-5 overflow-hidden rounded-[1.75rem] bg-[linear-gradient(100deg,var(--color-forest-deep),var(--color-forest-soft)_60%,var(--color-forest-deep))] p-6 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-10 lg:py-9 lg:pr-36">
          <div className="flex items-center gap-4 pr-16 sm:gap-6 lg:pr-0">
            <Mail className="h-10 w-10 shrink-0 text-gold-light sm:h-14 sm:w-14" strokeWidth={1.4} />
            <div>
              <h2 className="font-serif text-2xl font-bold italic leading-tight text-white sm:text-3xl">{content.title}</h2>
              <p className="text-base mt-1.5 leading-snug text-on-dark">{content.subtitle}</p>
            </div>
          </div>

          {success ? (
            <p role="status" className="flex items-center gap-3 rounded-2xl bg-white p-4 font-semibold text-leaf">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              {content.successText}
            </p>
          ) : (
            <form onSubmit={handleSubscribe}>
              <div className="flex flex-col gap-3 sm:flex-row sm:gap-0 sm:rounded-full sm:bg-white sm:p-1.5">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-label="Email address"
                  placeholder={content.placeholder}
                  className="h-12 w-full min-w-0 shrink-0 rounded-full sm:w-auto sm:flex-1 sm:shrink bg-white px-5 text-base text-forest placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 cursor-pointer items-center justify-center gap-3 rounded-full bg-gold px-7 font-bold text-forest transition-colors hover:bg-gold-light disabled:opacity-70"
                >
                  {content.buttonText}
                  {loading && <Loader2 className="h-5 w-5 animate-spin" />}
                </button>
              </div>
              {errorMsg && (
                <p role="alert" className="mt-2 px-2 text-sm font-semibold text-[#FFC9BD]">
                  {errorMsg}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
