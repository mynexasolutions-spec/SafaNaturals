import { getT } from '@/lib/site'
import { getCart } from '@/actions/cart'
import { NO_INDEX } from '@/lib/seo'
import { CornerAccentImage } from '@/components/storefront/CornerAccents'
import { getShippingConfig } from '@/actions/shipping'
import { getAppliedCoupon, getPublicOffers } from '@/actions/coupons'
import { shippingCopy } from '@/lib/shippingText'
import Link from 'next/link'
import { ShoppingBag, ShieldCheck, Heart, Leaf, FlaskConical, Truck } from 'lucide-react'
import { CartItemsList } from './_components/CartItemsList'

export const metadata = {
  title: 'Your Shopping Cart',
  description: 'Review your selected seeds and proceed to secure checkout.',
  robots: NO_INDEX,
}

export const dynamic = 'force-dynamic'

export default async function CartPage() {
  const tx = await getT()
  const [{ items }, shippingConfig, appliedCoupon, offers] = await Promise.all([
    getCart(),
    getShippingConfig(),
    getAppliedCoupon(),
    getPublicOffers(),
  ])

  const shipping = shippingCopy(shippingConfig)
  const totalPacks = items.reduce((sum: number, item: any) => sum + item.quantity, 0)

  return (
    <div className="bg-page min-h-screen text-forest pb-10 relative overflow-x-clip">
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

      <div className="container-main relative z-10 py-10 sm:py-14 lg:py-16">
        
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted mb-6 sm:mb-8">
          <Link href="/" className="hover:text-gold-text transition-colors">
            {tx('Home')}
          </Link>
          <span className="text-on-dark-muted">/</span>
          <Link href="/shop" className="hover:text-gold-text transition-colors">
            {tx('Shop')}
          </Link>
          <span className="text-on-dark-muted">/</span>
          <span className="text-forest font-bold">{tx('Shopping Cart')}</span>
        </nav>

        {/* ── Modern Hero Header (Home Page Typography & Style) ── */}
        <div className="text-center space-y-3 max-w-3xl mx-auto mb-8 sm:mb-12">
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-leaf-soft border border-leaf-line text-forest-soft text-xs font-semibold tracking-wider uppercase shadow-2xs">
            <ShoppingBag className="w-3.5 h-3.5 text-forest-soft" />
            <span>{tx('YOUR CART • PREMIUM SEEDS')}</span>
          </div>

          {/* Main Serif Headline with Pack Count Pill */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-forest leading-[1.2]">
              {tx('Shopping')} <span className="text-gold-shine">{tx('Cart')}</span>
            </h1>
            {items.length > 0 && (
              <span className="inline-flex items-center px-3 py-1 rounded-[5px] bg-leaf text-white text-xs sm:text-sm font-bold shadow-2xs">
                {totalPacks} {totalPacks === 1 ? tx('pack') : tx('packs')}
              </span>
            )}
          </div>

          {/* 4 Mini Trust Indicators (Consistent with Home & Shop) */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 pt-2 text-xs text-body font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="w-3.5 h-3.5 text-forest-soft" />
              <span>{tx('100% Natural')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FlaskConical className="w-3.5 h-3.5 text-gold-rich" />
              <span>{tx('Zero Preservatives')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-forest-soft" />
              <span>{tx('Premium Quality')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-gold-rich" />
              <span>{shipping.deliveryAbove}</span>
            </span>
          </div>
        </div>

        {/* ── Content: Empty State or Cart Items Grid ── */}
        {items.length === 0 ? (
          /* ── Modern Empty Cart Card ── */
          <div className="text-center py-12 sm:py-16 px-6 bg-white rounded-[5px] border border-line shadow-xs max-w-xl mx-auto space-y-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-tint border border-gold-line flex items-center justify-center text-gold-rich mx-auto shadow-2xs">
              <ShoppingBag className="w-8 h-8 sm:w-10 sm:h-10 text-gold-rich stroke-[1.5]" />
            </div>

            <div className="space-y-2">
              <h3 className="font-serif text-2xl sm:text-3xl font-extrabold text-forest">
                {tx('Your Cart is Empty')}
              </h3>
              <p className="text-base text-muted max-w-md mx-auto leading-relaxed">
                {tx('Looks like you haven\'t added any seeds yet. Explore our range and pick your favourites.')}
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[5px] bg-leaf hover:bg-forest px-7 py-3 text-xs sm:text-sm font-bold text-white shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <span>{tx('Browse All Seeds')}</span>
              </Link>
              <Link
                href="/wishlist"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[5px] bg-tint hover:bg-line text-forest border border-line px-6 py-3 text-xs sm:text-sm font-semibold transition-all active:scale-95 cursor-pointer"
              >
                <Heart className="w-4 h-4 text-rose-500" />
                <span>{tx('View Saved Wishlist')}</span>
              </Link>
            </div>

            {/* 3 Value Pillars */}
            <div className="pt-6 border-t border-line grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-base sm:text-lg font-extrabold text-forest">100%</p>
                <p className="text-xs text-muted">{tx('Pure & Natural')}</p>
              </div>
              <div className="border-x border-line">
                <p className="text-base sm:text-lg font-extrabold text-forest">0%</p>
                <p className="text-xs text-muted">{tx('Preservatives')}</p>
              </div>
              <div>
                <p className="text-base sm:text-lg font-extrabold text-forest">{shipping.statValue}</p>
                <p className="text-xs text-muted">{shipping.statLabel}</p>
              </div>
            </div>
          </div>
        ) : (
          <CartItemsList initialItems={items} shippingConfig={shippingConfig} appliedCoupon={appliedCoupon} offers={offers} />
        )}
      </div>
    </div>
  )
}
