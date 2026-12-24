import type { Metadata } from 'next'
import Link from 'next/link'
import { CornerAccentImage, CornerAccentsProvider } from '@/components/storefront/CornerAccents'
import { getCornerAccents } from '@/lib/cornerAccents'
import { NO_INDEX } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in or create an account with SAFA Naturals to order premium edible seeds.',
  robots: NO_INDEX,
}

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cornerAccents = await getCornerAccents()

  return (
    <CornerAccentsProvider accents={cornerAccents}>
    <div className="fluid-type min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-[#FDF6EF] py-6 sm:py-10 px-4 sm:px-6">
      {/* ── Ambient Background Lighting Gradients (Matching Home Page) ── */}
      <div
        className="absolute inset-0 pointer-events-none select-none z-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 10%, rgba(240, 152, 25, 0.08) 0%, transparent 45%),
            radial-gradient(circle at 92% 15%, rgba(224, 123, 12, 0.06) 0%, transparent 35%),
            radial-gradient(circle at 8% 85%, rgba(30,18,13, 0.06) 0%, transparent 40%)
          `,
        }}
      />

      {/* Decorative Corner Asset: Top Right Leaves (flipped so they hang from the top) */}
      <div className="absolute top-0 right-0 w-32 h-32 sm:w-48 sm:h-48 lg:w-64 lg:h-64 pointer-events-none select-none mix-blend-multiply z-0 -scale-100 opacity-100">
        <CornerAccentImage
          kind="leaves"
          alt=""
          fill
          className="object-contain object-bottom-left"
          sizes="(max-width: 768px) 128px, 256px"
          priority={false}
        />
      </div>

      {/* Top Navigation Bar: Back to Store */}
      <div className="w-full max-w-[450px] flex items-center justify-between mb-4 sm:mb-5 relative z-20">
        <Link
          href="/"
          className="inline-flex items-center min-h-11 gap-1.5 text-sm font-bold text-[#1E120D] hover:text-[#9A5F08] transition-colors rounded-[5px] bg-white border border-[#EDE4D9] px-3.5 py-1.5 shadow-2xs group"
        >
          <span>Back to Store</span>
        </Link>

        <span className="hidden text-sm font-semibold sm:inline text-[#7A6458] tracking-wide">
          Premium Edible Seeds
        </span>
      </div>

      {/* Main Form Content Container */}
      <div className="relative z-10 w-full max-w-[450px]">
        {children}
      </div>
    </div>
    </CornerAccentsProvider>
  )
}
