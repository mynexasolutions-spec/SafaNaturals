'use client'

import Image from 'next/image'

interface PageLoadingSpinnerProps {
  message?: string
  className?: string
}

export function PageLoadingSpinner({
  message = 'Premium Edible Seeds',
  className = '',
}: PageLoadingSpinnerProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center select-none ${className}`}
    >
      {/* ── Center Logo & Outside Small Rotating Circle ── */}
      <div className="relative flex items-center justify-center w-32 h-32 sm:w-36 sm:h-36">
        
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
            stroke="#EDE4D9"
            strokeWidth="2.5"
          />
          {/* Active Gradient Spinning Arc */}
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="url(#pageLoaderGrad)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="75 200"
          />
          <defs>
            <linearGradient id="pageLoaderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9A5F08" />
              <stop offset="100%" stopColor="#3A2015" />
            </linearGradient>
          </defs>
        </svg>

        {/* Center Brand Logo Box (Rounded 5px) */}
        <div className="relative z-10 w-[84px] h-[84px] sm:w-24 sm:h-24 p-1 flex items-center justify-center transition-transform duration-300">
          <Image
            src="/images/safa/icon.png"
            alt="SAFA Naturals"
            width={96}
            height={96}
            className="h-full w-full object-contain"
            priority
          />
        </div>
      </div>

      {/* ── Brand Typography Beneath Logo ── */}
      <div className="mt-4 sm:mt-5 space-y-1">
        <h3 className="font-serif text-base sm:text-lg lg:text-xl font-bold text-[#1E120D] tracking-tight">
          SAFA <span className="text-[#9A5F08]">Naturals</span>
        </h3>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7A6458]">
          {message}
        </p>

        {/* 3 Animated Micro-Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#9A5F08] animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-[#3A2015] animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-[#9A5F08] animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

