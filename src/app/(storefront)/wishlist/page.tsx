'use client'

import { useT } from '@/contexts/SiteContext'
import { useState, useEffect, useCallback } from 'react'
import { CornerAccentImage } from '@/components/storefront/CornerAccents'
import Link from 'next/link'
import {
  ShoppingCart,
  Check,
  Trash2,
  Heart,
  Loader2,
  Leaf,
  FlaskConical,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import { FALLBACK_PRODUCTS } from '@/lib/fallbackCatalog'
import { createClient } from '@/lib/supabase/client'
import { useCart } from '@/contexts/CartContext'
import { useShippingConfig } from '@/contexts/ShippingConfigContext'
import { shippingCopy } from '@/lib/shippingText'
import { addToCart } from '@/actions/cart'
import { ProductCard } from '@/components/storefront/ProductCard'
import { CARD_COLUMNS, toCardProduct, type CardProduct, type ProductRow } from '@/lib/productCard'

const WISHLIST_STORAGE_KEY = 'hs_agro_wishlist'

export default function WishlistPage() {
  const tx = useT()
  const { refreshCart } = useCart()
  const shipping = shippingCopy(useShippingConfig())
  const [wishlistItems, setWishlistItems] = useState<CardProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [isAddingAll, setIsAddingAll] = useState(false)
  const [addAllSuccess, setAddAllSuccess] = useState(false)


  // Load wishlist items from localStorage & resolve product data
  const loadWishlist = useCallback(async () => {
    try {
      if (typeof window === 'undefined') return

      const stored = localStorage.getItem(WISHLIST_STORAGE_KEY)
      if (!stored) {
        setWishlistItems([])
        setLoading(false)
        return
      }

      const parsed: Record<string, boolean> = JSON.parse(stored)
      const savedKeys = Object.keys(parsed).filter((key) => parsed[key] === true)

      if (savedKeys.length === 0) {
        setWishlistItems([])
        setLoading(false)
        return
      }

      // 1. Prepare Fallback Catalog Mapping
      const fallbackList = Object.values(FALLBACK_PRODUCTS).map(toCardProduct)

      // 2. Try fetching dynamic products from Supabase (separate UUIDs from slugs to prevent Postgres UUID parse errors)
      let dbItems: CardProduct[] = []
      try {
        const supabase = createClient()
        const isUuid = (val: string) =>
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val)

        const uuidKeys = savedKeys.filter(isUuid)
        const slugKeys = savedKeys.filter((k) => !isUuid(k))

        const fetchResults: ProductRow[] = []

        if (uuidKeys.length > 0) {
          const { data: byId } = await supabase
            .from('products')
            .select(CARD_COLUMNS)
            .in('id', uuidKeys)
            .eq('is_active', true)

          if (byId) fetchResults.push(...(byId as ProductRow[]))
        }

        if (slugKeys.length > 0) {
          const { data: bySlug } = await supabase
            .from('products')
            .select(CARD_COLUMNS)
            .in('slug', slugKeys)
            .eq('is_active', true)

          if (bySlug) fetchResults.push(...(bySlug as ProductRow[]))
        }

        dbItems = fetchResults.map(toCardProduct)
      } catch {
        // Fallback gracefully to static catalog
      }

      // 3. Resolve items for all saved keys (matching by id or slug)
      const resolvedMap = new Map<string, CardProduct>()

      for (const key of savedKeys) {
        // Check in Supabase items first
        const fromDb = dbItems.find((p) => p.id === key || p.slug === key)
        if (fromDb) {
          resolvedMap.set(fromDb.id, fromDb)
          continue
        }

        // Check in Fallback items
        const fromFallback = fallbackList.find((p) => p.id === key || p.slug === key)
        if (fromFallback) {
          resolvedMap.set(fromFallback.id, fromFallback)
        }
      }

      setWishlistItems(Array.from(resolvedMap.values()))
    } catch (err) {
      console.error('Failed to load wishlist:', err)
      setWishlistItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadWishlist()

    const handleWishlistUpdated = () => {
      loadWishlist()
    }

    window.addEventListener('hs_wishlist_updated', handleWishlistUpdated)
    window.addEventListener('storage', handleWishlistUpdated)

    return () => {
      window.removeEventListener('hs_wishlist_updated', handleWishlistUpdated)
      window.removeEventListener('storage', handleWishlistUpdated)
    }
  }, [loadWishlist])

  // Clear all items from wishlist
  const handleClearAll = () => {
    if (!window.confirm('Are you sure you want to remove all items from your wishlist?')) {
      return
    }

    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify({}))
      window.dispatchEvent(new Event('hs_wishlist_updated'))
      setWishlistItems([])
    } catch (err) {
      console.error('Failed to clear wishlist:', err)
    }
  }

  // Add all items in wishlist to cart
  const handleAddAllToCart = async () => {
    const validItems = wishlistItems.flatMap((item) => item.variants.find((v) => (v.stock ?? 1) > 0) ?? [])
    if (validItems.length === 0) return

    setIsAddingAll(true)
    let addedCount = 0

    try {
      for (const variant of validItems) {
        const res = await addToCart(variant.id, 1)
        if (res.success) addedCount++
      }

      if (addedCount > 0) {
        refreshCart()
        setAddAllSuccess(true)
        setTimeout(() => setAddAllSuccess(false), 3000)
      }
    } catch (err) {
      console.error('Error adding all to cart:', err)
    } finally {
      setIsAddingAll(false)
    }
  }

  return (
    <div className="bg-page min-h-screen text-forest relative overflow-hidden">
      {/* ── Ambient Background Lighting Gradients (Matching Shop & Home) ── */}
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

      {/* ── Main Container with py-10 sm:py-14 lg:py-16 ── */}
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
          <span className="text-forest font-bold">{tx('Wishlist')}</span>
        </nav>

        {/* ── Hero Header Banner (Consistent Typography & Color) ── */}
        <div className="text-center space-y-3 max-w-3xl mx-auto mb-8 sm:mb-12">
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-leaf-soft border border-leaf-line text-forest-soft text-xs font-semibold tracking-wider uppercase shadow-2xs">
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>{tx('YOUR SAVED SEEDS • WISHLIST')}</span>
          </div>

          {/* Main Serif Headline */}
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-forest leading-[1.2]">
            {tx('Your Kitchen')} <span className="text-gold-shine">{tx('Wishlist')}</span>
          </h1>

          {/* Subheading */}
          <p className="text-base text-muted max-w-2xl mx-auto leading-relaxed font-medium">
            {tx('All your saved seeds in one place.')}
          </p>

          {/* 4 Mini Trust Indicators */}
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
              <span>{tx('All-India Delivery')}</span>
            </span>
          </div>
        </div>

        {/* ── Success Banner for "Add All to Cart" ── */}
        {addAllSuccess && (
          <div className="mb-6 rounded-[5px] bg-leaf-soft border border-leaf-line p-3.5 text-center text-xs sm:text-sm font-bold text-forest-soft flex items-center justify-center gap-2 animate-in fade-in slide-in-from-top-2 duration-300">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{tx('All wishlisted items have been added to your cart successfully!')}</span>
          </div>
        )}

        {/* ── Content Area: Loading / Empty State / Products Grid ── */}
        {loading ? (
          /* Loading Skeleton Grid */
          <div data-reveal="each" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 2xl:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white rounded-[5px] border border-line p-3 sm:p-4 animate-pulse space-y-3"
              >
                <div className="aspect-square bg-stone-200/70 rounded-[5px]" />
                <div className="h-4 bg-stone-200/70 rounded-[5px] w-3/4" />
                <div className="h-3 bg-stone-200/50 rounded-[5px] w-1/2" />
                <div className="h-8 bg-stone-200/50 rounded-[5px] mt-4" />
              </div>
            ))}
          </div>
        ) : wishlistItems.length === 0 ? (
          /* ── Modern Empty Wishlist Card ── */
          <div className="text-center py-12 sm:py-16 px-6 bg-white rounded-[5px] border border-line shadow-xs max-w-xl mx-auto space-y-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-tint border border-gold-line flex items-center justify-center text-gold-rich mx-auto shadow-2xs">
              <Heart className="w-8 h-8 sm:w-10 sm:h-10 text-gold-rich stroke-[1.5]" />
            </div>

            <div className="space-y-2">
              <h3 className="font-serif text-2xl sm:text-3xl font-extrabold text-forest">
                {tx('Your Wishlist is Empty')}
              </h3>
              <p className="text-base text-muted max-w-md mx-auto leading-relaxed">
                {tx('Looks like you haven\'t saved anything yet. Tap the heart on any product to save it here.')}
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[5px] bg-leaf hover:bg-forest px-7 py-3 text-xs sm:text-sm font-bold text-white shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <span>{tx('Explore All Seeds')}</span>
              </Link>
              <Link
                href="/about"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[5px] bg-tint hover:bg-line text-forest border border-line px-6 py-3 text-xs sm:text-sm font-semibold transition-all active:scale-95 cursor-pointer"
              >
                <span>{tx('About Our Seeds')}</span>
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
          /* ── Wishlist Active Grid with Header Actions ── */
          <div>
            {/* Header Action Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-line">
              <div className="text-xs sm:text-sm text-body">
                {tx('Showing')} <strong className="text-forest font-extrabold">{wishlistItems.length}</strong> {tx('saved')} {wishlistItems.length === 1 ? tx('item') : tx('items')} {tx('in your wishlist')}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Add All to Cart Button */}
                <button
                  type="button"
                  onClick={handleAddAllToCart}
                  disabled={isAddingAll}
                  className="inline-flex items-center gap-1.5 rounded-[5px] bg-leaf hover:bg-forest px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isAddingAll ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShoppingCart className="w-3.5 h-3.5" />
                  )}
                  <span>{isAddingAll ? tx('Adding to Cart...') : tx('Add All to Cart')}</span>
                </button>

                {/* Clear All Wishlist Button */}
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1.5 rounded-[5px] bg-white hover:bg-rose-50 border border-line hover:border-rose-300 px-3 py-1.5 text-xs font-semibold text-muted hover:text-rose-600 transition-colors shadow-2xs active:scale-95 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{tx('Clear All')}</span>
                </button>

                <Link
                  href="/shop"
                  className="text-xs font-bold text-forest hover:text-gold-text underline transition-colors ml-1 hidden sm:inline"
                >
                  {tx('Continue Shopping')}
                </Link>
              </div>
            </div>

            {/* Product Grid: 2 cols on mobile, 3 on tablet, 4 on desktop */}
            <div data-reveal="each" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 2xl:gap-6">
              {wishlistItems.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

