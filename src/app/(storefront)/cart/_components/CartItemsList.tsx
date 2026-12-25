'use client'

import { useT } from '@/contexts/SiteContext'
import { useEffect, useState, useTransition } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Trash2,
  Minus,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Truck,
  Tag,
  Sparkles,
  Lock,
  RotateCcw,
  X,
} from 'lucide-react'
import { removeFromCart, updateCartQuantity } from '@/actions/cart'
import { applyCoupon, removeCoupon } from '@/actions/coupons'
import { computeDiscount, describeCouponFull, type CouponRules } from '@/lib/coupons'
import { useCart } from '@/contexts/CartContext'
import type { ShippingConfig } from '@/actions/shipping'

type CartItem = {
  id: string
  quantity: number
  variant_id: string
  product_variants: {
    id: string
    variant_name: string
    price: number
    original_price: number | null
    stock_quantity: number
    is_active: boolean
    product_id: string
    products: {
      id: string
      name: string
      slug: string
      featured_image_url: string | null
    }
  }
}

export function CartItemsList({
  initialItems,
  shippingConfig,
  appliedCoupon = null,
  offers = [],
}: {
  initialItems: any[]
  shippingConfig: ShippingConfig
  appliedCoupon?: CouponRules | null
  offers?: CouponRules[]
}) {
  const tx = useT()
  const [items, setItems] = useState<CartItem[]>(initialItems as CartItem[])
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [couponCode, setCouponCode] = useState('')
  const [couponMessage, setCouponMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const [coupon, setCoupon] = useState<CouponRules | null>(appliedCoupon)
  const [couponPending, startCouponTransition] = useTransition()
  const { refreshCart } = useCart()

  // Keep local state in sync when the server sends fresh cart data
  useEffect(() => {
    setItems(initialItems as CartItem[])
  }, [initialItems])

  const FREE_SHIPPING_THRESHOLD = shippingConfig.free_shipping_threshold
  const SHIPPING_COST = shippingConfig.standard_shipping_cost

  const handleRemove = async (id: string) => {
    setLoadingId(id)
    try {
      const result = await removeFromCart(id)
      if (result.success) {
        setItems((prev) => prev.filter((i) => i.id !== id))
        refreshCart()
      }
    } finally {
      setLoadingId(null)
    }
  }

  const handleQuantityChange = async (id: string, newQty: number) => {
    if (newQty <= 0) {
      handleRemove(id)
      return
    }
    setLoadingId(id)
    try {
      const result = await updateCartQuantity(id, newQty)
      if (result.success) {
        setItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, quantity: newQty } : item))
        )
        refreshCart()
      }
    } finally {
      setLoadingId(null)
    }
  }

  const submitCoupon = (rawCode: string) => {
    if (!rawCode.trim()) return

    startCouponTransition(async () => {
      const res = await applyCoupon(rawCode)
      if (res.success) {
        setCoupon(res.coupon)
        setCouponCode('')
        setCouponMessage({ text: `Coupon ${res.coupon.code} applied! You save ₹${res.discount}.`, isError: false })
      } else {
        setCouponMessage({ text: res.error, isError: true })
      }
    })
  }

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault()
    submitCoupon(couponCode)
  }

  const handleRemoveCoupon = () => {
    startCouponTransition(async () => {
      await removeCoupon()
      setCoupon(null)
      setCouponMessage(null)
    })
  }

  const subtotal = items.reduce((sum, item) => {
    return sum + (item.product_variants.price * item.quantity)
  }, 0)

  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)
  const shipping = isFreeShipping ? 0 : SHIPPING_COST
  const couponDiscount = coupon ? computeDiscount(coupon, subtotal) : 0
  const couponBelowMinimum = !!coupon && subtotal < coupon.min_order_amount
  const total = subtotal - couponDiscount + shipping

  // Public coupons this cart already qualifies for, best saving first
  const eligibleOffers = coupon
    ? []
    : offers
        .filter((offer) => subtotal >= offer.min_order_amount)
        .map((offer) => ({ offer, saving: computeDiscount(offer, subtotal) }))
        .filter((entry) => entry.saving > 0)
        .sort((a, b) => b.saving - a.saving)
        .slice(0, 3)
  const progressPercent = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100))

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-x-8 xl:gap-x-10">
      
      {/* ── Left Column: Cart Items (7 cols) ── */}
      <section className="lg:col-span-7 space-y-5">
        
        {/* ── Free Delivery Progress Banner ── */}
        <div className="bg-white rounded-[5px] p-4 sm:p-5 border border-line shadow-2xs">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs sm:text-sm font-bold text-forest">
              {isFreeShipping ? (
                <span className="text-emerald-700 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600 fill-emerald-600/30" />
                  <span>{tx('Congratulations! You qualify for')} <strong>{tx('FREE Delivery!')}</strong></span>
                </span>
              ) : (
                <span>
                  {tx('Add')} <strong className="text-gold-text">₹{remainingForFreeShipping.toFixed(0)}</strong> {tx('more to unlock')} <strong>{tx('FREE Delivery!')}</strong>
                </span>
              )}
            </span>
            <span className="text-xs font-bold text-muted">
              {progressPercent}%
            </span>
          </div>

          <div className="w-full bg-tint rounded-[5px] h-2.5 overflow-hidden border border-line/80">
            <div 
              className="bg-gradient-to-r from-gold-light to-gold h-full rounded-[5px] transition-all duration-500 ease-out" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* ── Cart Items List ── */}
        <div className="space-y-3.5">
          {items.map((item) => {
            const variant = item.product_variants
            const product = variant.products
            const isLoading = loadingId === item.id
            const itemTotal = variant.price * item.quantity
            const originalPrice = variant.original_price
            const hasDiscount = originalPrice && originalPrice > variant.price

            return (
              <div 
                key={item.id} 
                className={`bg-white rounded-[5px] border border-line hover:border-leaf/40 p-3.5 sm:p-4 shadow-2xs hover:shadow-xs transition-all flex gap-3.5 sm:gap-5 items-center relative ${
                  isLoading ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                {/* Product Thumbnail */}
                <Link href={`/product/${product.slug}`} className="shrink-0 group">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[5px] overflow-hidden bg-page relative border border-line group-hover:scale-105 transition-transform duration-300">
                    {product.featured_image_url ? (
                      <Image
                        src={product.featured_image_url}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 80px, 96px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-600 bg-page">
                        <ShoppingBag className="w-6 h-6 opacity-40" />
                      </div>
                    )}
                  </div>
                </Link>

                {/* Info & Quantity Container */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${product.slug}`}>
                        <h3 className="font-serif text-sm sm:text-base font-bold text-forest truncate hover:text-gold-text transition-colors leading-snug">
                          {product.name}
                        </h3>
                      </Link>

                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1">
                        <span className="px-2 py-0.5 rounded-[5px] bg-page border border-line text-xs font-bold text-muted shrink-0">
                          {variant.variant_name}
                        </span>
                        <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                          <span>{tx('In Stock')}</span>
                        </span>
                      </div>
                    </div>

                    {/* Delete Item Button */}
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      disabled={isLoading}
                      className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center text-stone-600 hover:text-rose-600 hover:bg-rose-50 rounded-[5px] border border-transparent hover:border-rose-200 transition-colors cursor-pointer shrink-0 group/del"
                      title="Remove item"
                      aria-label={`Remove ${product.name} from cart`}
                    >
                      <Trash2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 group-hover/del:scale-110 transition-transform" />
                    </button>
                  </div>

                  {/* Pricing and Stepper Row */}
                  <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-3 pt-2.5 border-t border-line">
                    
                    {/* Quantity Pill Stepper */}
                    <div className="inline-flex items-center rounded-[5px] bg-page border border-line p-0.5 shadow-2xs">
                      <button
                        type="button"
                        onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                        disabled={isLoading}
                        aria-label="Decrease quantity"
                        className="w-10 h-11 lg:w-8 lg:h-8 flex items-center justify-center rounded-[4px] bg-white text-forest hover:bg-leaf hover:text-white transition-colors disabled:opacity-40 shadow-xs cursor-pointer active:scale-95"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      
                      <span className="w-7 sm:w-10 text-center font-extrabold text-forest text-sm">
                        {item.quantity}
                      </span>
                      
                      <button
                        type="button"
                        onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                        disabled={isLoading || item.quantity >= variant.stock_quantity}
                        aria-label="Increase quantity"
                        className="w-10 h-11 lg:w-8 lg:h-8 flex items-center justify-center rounded-[4px] bg-white text-forest hover:bg-leaf hover:text-white transition-colors disabled:opacity-40 shadow-xs cursor-pointer active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Price Calculation */}
                    <div className="text-right">
                      <div className="flex items-baseline justify-end gap-1.5">
                        <span className="text-base sm:text-lg lg:text-xl font-extrabold text-gold-text">
                          ₹{itemTotal.toFixed(0)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-stone-600 line-through">
                            ₹{(originalPrice * item.quantity).toFixed(0)}
                          </span>
                        )}
                      </div>
                      {item.quantity > 1 && (
                        <p className="text-xs text-muted">
                          ₹{variant.price} {tx('each')}
                        </p>
                      )}
                    </div>

                  </div>
                </div>

              </div>
            )
          })}
        </div>

        {/* Back Link to Shop */}
        <div className="pt-2">
          <Link 
            href="/shop" 
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gold-text hover:text-forest transition-colors group"
          >
            <span>{tx('Add more seeds')}</span>
          </Link>
        </div>
      </section>

      {/* ── Right Column: Order Summary (5 cols, Sticky on Desktop) ── */}
      <section className="mt-8 lg:mt-0 lg:col-span-5 relative">
        <div className="bg-white rounded-[5px] border border-line p-5 sm:p-7 shadow-xs sticky top-[calc(var(--header-height)+1rem)] z-20 space-y-5">
          
          {/* Header */}
          <div className="border-b border-line pb-3.5">
            <h2 className="font-serif text-lg sm:text-xl font-extrabold text-forest">
              {tx('Order Summary')}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {tx('Review your cart before secure checkout')}
            </p>
          </div>

          {/* Price Breakdown */}
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex justify-between items-center text-body">
              <span>{tx('Items Subtotal (')}{items.reduce((s, i) => s + i.quantity, 0)} {tx('packs)')}</span>
              <span className="font-bold text-forest">₹{subtotal.toFixed(2)}</span>
            </div>

            {coupon && couponDiscount > 0 && (
              <div className="flex justify-between items-center text-emerald-700">
                <span className="flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5" />
                  <span>{tx('Coupon (')}{coupon.code})</span>
                </span>
                <span className="font-bold">-₹{couponDiscount.toFixed(2)}</span>
              </div>
            )}
            
            <div className="flex justify-between items-center text-body">
              <span className="flex items-center gap-1">
                <span>{tx('Delivery Charges')}</span>
                <Truck className="w-3.5 h-3.5 text-muted" />
              </span>
              {isFreeShipping ? (
                <span className="px-2 py-0.5 rounded-[5px] bg-leaf-soft border border-leaf-line text-xs font-extrabold text-forest-soft uppercase tracking-wide">
                  {tx('FREE')}
                </span>
              ) : (
                <span className="font-bold text-forest">₹{shipping.toFixed(2)}</span>
              )}
            </div>

            {/* Promo Code Box */}
            <div className="pt-2 border-t border-line">
              {coupon ? (
                <div
                  className={`flex items-center justify-between gap-2 rounded-[5px] border px-3 py-2 ${
                    couponBelowMinimum ? 'bg-amber-50 border-amber-200' : 'bg-leaf-soft border-leaf-line'
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`text-xs font-extrabold ${couponBelowMinimum ? 'text-amber-800' : 'text-forest-soft'}`}>
                      <Tag className="inline w-3 h-3 mr-1 -mt-0.5" />
                      {coupon.code}
                      <span className="ml-1.5 font-semibold">{describeCouponFull(coupon)}</span>
                    </p>
                    {couponBelowMinimum ? (
                      <p className="text-xs text-amber-700">
                        {tx('Add ₹')}{Math.ceil(coupon.min_order_amount - subtotal)} {tx('more to use this coupon.')}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    disabled={couponPending}
                    aria-label="Remove coupon"
                    className="shrink-0 rounded p-1 text-muted hover:text-rose-600 hover:bg-white/70 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder={tx('Have a coupon code?')}
                      className="w-full rounded-[5px] bg-page border border-line py-2 pl-3 pr-8 text-xs text-forest placeholder:normal-case placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-leaf focus:border-leaf transition-all uppercase"
                    />
                    <Tag className="w-3.5 h-3.5 text-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <button
                    type="submit"
                    disabled={couponPending}
                    className="rounded-[5px] bg-tint hover:bg-leaf text-leaf hover:text-white border border-line hover:border-leaf px-3.5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {couponPending ? tx('Checking...') : tx('Apply')}
                  </button>
                </form>
              )}

              {eligibleOffers.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  <p className="text-xs font-semibold text-muted">{tx('You can use this coupon on your order:')}</p>
                  {eligibleOffers.map(({ offer, saving }) => (
                    <button
                      key={offer.code}
                      type="button"
                      onClick={() => submitCoupon(offer.code)}
                      disabled={couponPending}
                      className="w-full flex items-center justify-between gap-2 rounded-[5px] border border-dashed border-leaf/60 bg-surface hover:bg-gold-soft px-3 py-2 text-left transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <span className="min-w-0">
                        <span className="font-mono text-xs font-extrabold tracking-wide text-gold-text">{offer.code}</span>
                        <span className="block text-xs text-body">
                          {describeCouponFull(offer)} {tx('· you save ₹')}{saving}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-bold text-gold-text">{tx('Tap to apply')}</span>
                    </button>
                  ))}
                </div>
              )}

              {couponMessage && (
                <p
                  className={`mt-1.5 text-xs font-semibold ${
                    couponMessage.isError ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {couponMessage.text}
                </p>
              )}
            </div>

            {/* Grand Total */}
            <div className="border-t border-line pt-4 flex justify-between items-baseline">
              <div>
                <span className="font-serif text-base sm:text-lg font-extrabold text-forest block">
                  {tx('Grand Total')}
                </span>
                <span className="text-xs text-muted">{tx('Inclusive of all GST & taxes')}</span>
              </div>
              <span className="text-2xl sm:text-3xl font-extrabold text-gold-text">
                ₹{total.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Checkout CTA Button */}
          <Link 
            href="/checkout"
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 sm:py-4 bg-leaf hover:bg-forest text-white font-bold rounded-[5px] shadow-xs hover:shadow-md transition-all active:scale-95 text-center text-sm sm:text-base cursor-pointer"
          >
            <span>{tx('Proceed to Checkout')}</span>
          </Link>

          {/* 4 Trust Badges in Cart */}
          <div className="pt-3 border-t border-line grid grid-cols-2 gap-2 text-xs text-body">
            <div className="flex items-center gap-2 p-2 rounded-[5px] bg-page border border-line">
              <Lock className="w-4 h-4 text-gold-text shrink-0" />
              <span className="font-semibold leading-tight">{tx('100% Secure Payment')}</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-[5px] bg-page border border-line">
              <ShieldCheck className="w-4 h-4 text-gold-text shrink-0" />
              <span className="font-semibold leading-tight">{tx('Premium Quality')}</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-[5px] bg-page border border-line">
              <Truck className="w-4 h-4 text-gold-text shrink-0" />
              <span className="font-semibold leading-tight">{tx('Pan-India Dispatch')}</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-[5px] bg-page border border-line">
              <RotateCcw className="w-4 h-4 text-gold-text shrink-0" />
              <span className="font-semibold leading-tight">{tx('Resealable Pouch')}</span>
            </div>
          </div>

        </div>
      </section>

    </div>
  )
}
