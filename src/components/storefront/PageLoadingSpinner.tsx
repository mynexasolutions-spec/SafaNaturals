'use client'

import Image from 'next/image'
import { useSite } from '@/contexts/SiteContext'

interface PageLoadingSpinnerProps {
  message?: string
  className?: string
}

export function PageLoadingSpinner({
  message,
  className = '',
}: PageLoadingSpinnerProps) {
  const { brand } = useSite()
  return (
    <div
      className={`flex flex-col items-center justify-center text-center select-none ${className}`}
    >
      {/* ── Center Logo & Outside Small Rotating Circle ── */}
      <div className="relative flex items-center justify-center w-56 h-56 sm:w-64 sm:h-64">
        
        {/* Outside Rotating Circle (Small, Modern Gradient Arc) */}
        <svg
          className="absolute inset-0 w-full h-full animate-spin pointer-events-none"
          style={{ animationDuration: '1.2s' }}
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          {/* Faint Background Track Ring */}
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="var(--color-line)"
            strokeWidth="1.5"
          />
          {/* Active Gradient Spinning Arc */}
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="url(#pageLoaderGrad)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="75 200"
          />
          <defs>
            <linearGradient id="pageLoaderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--color-leaf)" />
              <stop offset="100%" stopColor="var(--color-forest-soft)" />
            </linearGradient>
          </defs>
        </svg>

        {/* Full brand logo. `sizes` matches the navbar logo so the cached file is reused. */}
        <Image
          src={brand.logoImage}
          alt={brand.siteName}
          width={960}
          height={234}
          sizes="230px"
          className="relative z-10 h-auto w-40 sm:w-[185px]"
          priority
        />
      </div>

      {/* ── Tagline Beneath Logo ── */}
      <div className="mt-4 sm:mt-5 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
          {message ?? brand.tagline}
        </p>

        {/* 3 Animated Micro-Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-leaf animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-forest-soft animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-leaf animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

