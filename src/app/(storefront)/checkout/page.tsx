import { getT } from '@/lib/site'
import { createAdminClient } from '@/lib/supabase/admin'
import { NO_INDEX } from '@/lib/seo'
import { CornerAccentImage } from '@/components/storefront/CornerAccents'
import { getEffectiveUser } from '@/lib/userAuth'
import { redirect } from 'next/navigation'
import { getBuyNowItems, getCart } from '@/actions/cart'
import { readBuyNow } from '@/lib/buyNow'
import { getShippingConfig } from '@/actions/shipping'
import { getAppliedCoupon, getPublicOffers } from '@/actions/coupons'
import { CheckoutClient } from './_components/CheckoutClient'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'

export const metadata = {
  title: 'Secure Checkout',
  description: 'Complete your order of premium edible seeds.',
  robots: NO_INDEX,
}

export const dynamic = 'force-dynamic'

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const buyNow = readBuyNow(await searchParams)
  const tx = await getT()
  const user = await getEffectiveUser()

  // Get the items (the cart, or the single Buy Now product) & Shipping Configuration in parallel
  const [{ items }, shippingConfig, appliedCoupon, offers] = await Promise.all([
    buyNow ? getBuyNowItems(buyNow) : getCart(),
    getShippingConfig(),
    getAppliedCoupon(),
    getPublicOffers(),
  ])

  if (!items || items.length === 0) {
    redirect('/cart')
  }

  // Get Addresses if authenticated
  let addresses = []
  if (user) {
    const adminClient = createAdminClient()
    const { data } = await adminClient
      .from('addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
    if (data) addresses = data
  }

  return (
    <div className="bg-page min-h-screen text-forest pb-12 sm:pb-16 relative overflow-x-clip">
      {/* ── Ambient Background Lighting Gradients (Matching Home Page) ── */}
      <div
        className="absolute inset-0 pointer-events-none select-none z-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 5%, rgba(243,188,36, 0.07) 0%, transparent 45%),
            radial-gradient(circle at 92% 12%, rgba(243,188,36, 0.06) 0%, transparent 35%),
            radial-gradient(circle at 5% 40%, rgba(11,61,11, 0.05) 0%, transparent 40%),
            radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.6) 0%, transparent 70%)
          `,
        }}
      />

      {/* Decorative Corner Asset: Top Right Leaves */}
      <div className="absolute top-0 right-0 w-24 h-[84px] sm:w-32 sm:h-32 lg:w-40 lg:h-40 xl:w-72 xl:h-72 pointer-events-none select-none mix-blend-multiply z-0 opacity-100">
        <CornerAccentImage
          kind="leaves"
          alt=""
          fill
          className="object-contain object-top-right"
          sizes="(max-width: 640px) 96px, 320px"
          priority={false}
        />
      </div>

      <div className="container-main relative z-10 py-8 sm:py-12">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted mb-6 sm:mb-8">
          <Link href="/" className="hover:text-gold-text transition-colors">
            {tx('Home')}
          </Link>
          <span className="text-on-dark-muted">/</span>
          <Link href="/cart" className="hover:text-gold-text transition-colors">
            {tx('Cart')}
          </Link>
          <span className="text-on-dark-muted">/</span>
          <span className="text-forest font-bold">{tx('Secure Checkout')}</span>
        </nav>

        {/* ── Modern Hero Header (Home Page Typography & Style) ── */}
        <div className="text-center space-y-2.5 max-w-2xl mx-auto mb-8 sm:mb-12">
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-leaf-soft border border-leaf-line text-forest-soft text-xs font-semibold tracking-wider uppercase shadow-2xs">
            <ShieldCheck className="w-3.5 h-3.5 text-forest-soft" />
            <span>{tx('100% PURE & SECURE CHECKOUT')}</span>
          </div>

          {/* Heading */}
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-forest">
            {tx('Complete Your Order')}
          </h1>

          {/* Subheading */}
          <p className="text-base text-muted max-w-xl mx-auto leading-relaxed">
            {tx('Fast doorstep delivery across India. Pay with Cash on Delivery (COD).')}
          </p>
        </div>

        <CheckoutClient 
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          initialItems={items as any[]} 
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          addresses={addresses as any[]} 
          isAuthenticated={!!user}
          userEmail={user?.email || ''}
          shippingConfig={shippingConfig}
          appliedCoupon={appliedCoupon}
          offers={offers}
          buyNow={buyNow}
        />
      </div>
    </div>
  )
}
