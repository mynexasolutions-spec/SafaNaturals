'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Check,
  Heart,
  ShoppingCart,
  Zap,
  Leaf,
  Loader2,
} from 'lucide-react'
import { addToCart } from '@/actions/cart'
import { useCart } from '@/contexts/CartContext'
import { useSite, useT } from '@/contexts/SiteContext'
import { resolveHomeIcon } from '@/lib/homeIcons'
import { useShippingConfig } from '@/contexts/ShippingConfigContext'
import { shippingCopy } from '@/lib/shippingText'
import { getWishlistMap, isProductWishlisted, toggleWishlistProduct } from '@/lib/wishlist'

type Variant = {
  id: string
  variant_name: string
  price: number
  original_price: number | null
  stock_quantity: number
  is_active: boolean
}

export function ProductVariantSelector({ variants, productId, slug }: { variants: Variant[]; productId: string; slug: string }) {
  const tx = useT()
  const { productPage } = useSite()
  // Deduplicate by variant_name to ensure clean UI
  const uniqueMap = new Map<string, Variant>()
  variants
    .filter((v) => v.is_active && v.stock_quantity > 0)
    .forEach((v) => {
      if (!uniqueMap.has(v.variant_name)) {
        uniqueMap.set(v.variant_name, v)
      }
    })

  const activeVariants = Array.from(uniqueMap.values())
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(
    activeVariants.length > 0 ? activeVariants[0] : null
  )
  const [quantity, setQuantity] = useState(1)
  const [isAdding, setIsAdding] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [addedSuccess, setAddedSuccess] = useState(false)
  const [wishlisted, setWishlisted] = useState(false)
  const router = useRouter()
  const { refreshCart } = useCart()
  const shipping = shippingCopy(useShippingConfig())

  useEffect(() => {
    const sync = () => setWishlisted(isProductWishlisted(getWishlistMap(), productId, slug))
    sync()
    window.addEventListener('hs_wishlist_updated', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('hs_wishlist_updated', sync)
      window.removeEventListener('storage', sync)
    }
  }, [productId, slug])

  if (activeVariants.length === 0) {
    return (
      <div className="py-6">
        <span className="text-xl font-bold text-gray-500">{tx('Out of Stock')}</span>
        <button
          disabled
          className="mt-4 w-full rounded-full bg-gray-300 py-3.5 px-8 text-white font-bold cursor-not-allowed"
        >
          {tx('Currently Unavailable')}
        </button>
      </div>
    )
  }

  const hasDiscount =
    selectedVariant?.original_price &&
    selectedVariant.original_price > selectedVariant.price
  const discountSavings = hasDiscount
    ? selectedVariant!.original_price! - selectedVariant!.price
    : 0
  const discountPercent = hasDiscount
    ? Math.round((discountSavings / selectedVariant!.original_price!) * 100)
    : 0

  const handleAddToCart = async () => {
    if (!selectedVariant) return
    setIsAdding(true)

    const result = await addToCart(selectedVariant.id, quantity)

    if (result.success) {
      setAddedSuccess(true)
      refreshCart()
      setTimeout(() => setAddedSuccess(false), 2200)
    } else {
      alert(result.error || 'Failed to add to cart')
    }

    setIsAdding(false)
  }

  const handleBuyNow = async () => {
    if (!selectedVariant) return
    setIsBuying(true)

    const result = await addToCart(selectedVariant.id, quantity)

    if (result.success) {
      refreshCart()
      router.push('/checkout')
    } else {
      alert(result.error || 'Failed to add to cart')
      setIsBuying(false)
    }
  }

  return (
    <div className="space-y-4 mt-2">
      
      {/* ── Price & Savings Bar (Exact Reference Image Styling) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-[5px] bg-surface border border-line shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="text-3xl sm:text-4xl font-extrabold text-gold-text">
            ₹{selectedVariant?.price}
          </span>
          {hasDiscount && (
            <span className="text-base sm:text-[20px] text-stone-600 line-through">
              ₹{selectedVariant?.original_price}
            </span>
          )}
          {hasDiscount && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-[5px] bg-gold-soft border border-gold/40 text-xs font-bold text-gold-text uppercase tracking-wide">
              {tx('SAVE ₹')}{discountSavings} ({discountPercent}{tx('% OFF)')}
            </span>
          )}
        </div>

        <span className="text-xs text-muted font-medium">
          {tx('Inclusive of all taxes')}
        </span>
      </div>

      {/* ── Pack Size Selector Cards (Exact Reference Image 3-Column Layout) ── */}
      {activeVariants.length > 0 && (
        <div className="space-y-4 pt-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-extrabold uppercase tracking-wider text-forest">
              {tx('SELECT PACK SIZE')}
            </span>
            <span className="font-bold text-gold-text">
              {tx('Selected:')} {selectedVariant?.variant_name}
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {activeVariants.map((variant) => {
              const isSelected = selectedVariant?.id === variant.id
              return (
                <button
                  key={variant.id}
                  onClick={() => {
                    setSelectedVariant(variant)
                    setQuantity((current) => Math.min(current, variant.stock_quantity))
                  }}
                  type="button"
                  className={`py-3 px-3 rounded-[5px] border text-center transition-all duration-200 cursor-pointer relative shadow-xs active:scale-[0.98] ${
                    isSelected
                      ? 'border-2 border-leaf bg-surface ring-2 ring-leaf/15'
                      : 'border-line bg-white hover:border-leaf/50 hover:bg-page text-forest'
                  }`}
                >
                  <p
                    className={`text-xs sm:text-sm font-bold truncate ${
                      isSelected ? 'text-forest' : 'text-forest'
                    }`}
                  >
                    {variant.variant_name}
                  </p>
                  <p className="text-base font-semibold text-muted mt-[6px]">
                    ₹{variant.price}
                  </p>

                  {/* Top-Right Circular Checkmark Badge */}
                  {isSelected && (
                    <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-leaf text-white flex items-center justify-center shadow-xs">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Quantity Stepper & Action Buttons ── */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          
          {/* Quantity Stepper */}
          <div className="flex items-center border border-line rounded-[5px] bg-white h-12 px-1 shrink-0 shadow-xs">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              type="button"
              className="w-11 h-11 flex items-center justify-center text-body hover:text-gold-text transition-colors rounded-full cursor-pointer font-bold text-base active:scale-90"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="w-8 text-center font-extrabold text-sm text-forest">
              {quantity}
            </span>
            <button
              onClick={() =>
                setQuantity(Math.min(selectedVariant?.stock_quantity || 1, quantity + 1))
              }
              type="button"
              className="w-11 h-11 flex items-center justify-center text-body hover:text-gold-text transition-colors rounded-[5px] cursor-pointer font-bold text-base active:scale-90"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => setWishlisted(toggleWishlistProduct(productId, slug))}
            aria-pressed={wishlisted}
            className="inline-flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[5px] border border-line bg-white px-3 text-base font-bold text-forest shadow-xs transition-colors hover:border-leaf/50 hover:bg-tint"
          >
            <Heart className={`h-5 w-5 ${wishlisted ? 'fill-leaf text-gold-text' : ''}`} />
            {wishlisted ? tx('In Wishlist') : tx('Add to Wishlist')}
          </button>

          {/* Add to Cart + Buy Now: a fixed bar above the bottom menu on phones and tablets */}
          <div data-buy-bar className="fixed inset-x-0 bottom-[calc(65px+env(safe-area-inset-bottom))] z-30 flex gap-2.5 border-t border-line bg-surface px-4 py-2.5 lg:static lg:z-auto lg:w-full lg:gap-3 lg:border-0 lg:bg-transparent lg:p-0">
          <button
            onClick={handleAddToCart}
            type="button"
            disabled={isAdding || isBuying || addedSuccess}
            className={`flex-1 whitespace-nowrap font-bold rounded-[5px] h-12 px-3 text-base transition-all duration-200 inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs border-2 active:scale-[0.98] ${
              addedSuccess
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-emerald-900/20'
                : 'bg-white border-leaf text-leaf hover:bg-tint'
            }`}
          >
            {isAdding ? (
              <Loader2 className="w-4 h-4 animate-spin text-gold-text" />
            ) : addedSuccess ? (
              <>
                <Check className="tick-pop w-4 h-4" />
                <span>{tx('Added to Cart!')}</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4" />
                <span>{tx('Add to Cart')}</span>
              </>
            )}
          </button>

          {/* Buy Now Button */}
          <button
            onClick={handleBuyNow}
            type="button"
            disabled={isAdding || isBuying || addedSuccess}
            className="flex-1 whitespace-nowrap font-bold rounded-[5px] h-12 px-3 text-base bg-gradient-to-r from-leaf to-forest text-white hover:opacity-95 shadow-md shadow-leaf/25 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {isBuying ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <>
                <Zap className="w-4 h-4 fill-white" />
                <span>{tx('Buy Now')}</span>
              </>
            )}
          </button>
          </div>

        </div>
      </div>

      {/* Benefits: 2 x 2 on phones, one row of 4 above that */}
      <ul className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4 sm:gap-3">
        {productPage.highlights.map((item, i) => {
          const Icon = resolveHomeIcon(item.icon, Leaf)
          return (
            <li
              key={i}
              className="flex min-w-0 items-center gap-2.5 rounded-[5px] border border-line bg-white/60 p-2.5 sm:flex-col sm:gap-1.5 sm:px-1.5 sm:py-3 sm:text-center"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-leaf">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 text-sm leading-tight">
                <strong className="block text-forest">{item.title}</strong>
                <span className="text-muted">{item.subtitle}</span>
              </span>
            </li>
          )
        })}
      </ul>

      <div className="grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-3 sm:justify-items-center">
        {productPage.promises.map((item, i) => {
          const Icon = resolveHomeIcon(item.icon, Leaf)
          return (
            <div key={i} className="flex items-center gap-2.5">
              <Icon className="w-5 h-5 text-gold-text shrink-0" />
              <div className="text-left leading-tight">
                <p className="text-xs font-bold text-forest">{item.title}</p>
                <p className="text-xs text-muted">{item.subtitle.replace('{free shipping}', shipping.ordersAbove)}</p>
              </div>
            </div>
          )
        })}
      </div>

    </div>
  )
}
