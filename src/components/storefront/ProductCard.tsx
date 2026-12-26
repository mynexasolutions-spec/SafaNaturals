'use client'

import { useT } from '@/contexts/SiteContext'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Check, ChevronDown, Heart, Loader2, ShoppingCart, Star } from 'lucide-react'
import { addToCart } from '@/actions/cart'
import { buyNowUrl } from '@/lib/buyNow'
import { useCart } from '@/contexts/CartContext'
import { getWishlistMap, isProductWishlisted, toggleWishlistProduct } from '@/lib/wishlist'
import type { CardProduct } from '@/lib/productCard'

/** The one product card for the whole storefront. */
export function ProductCard({ product }: { product: CardProduct }) {
  const tx = useT()
  const router = useRouter()
  const { refreshCart } = useCart()
  const [variantIndex, setVariantIndex] = useState(() => Math.max(0, product.variants.findIndex((v) => (v.stock ?? 1) > 0)))
  const [status, setStatus] = useState<'idle' | 'adding' | 'added' | 'buying'>('idle')
  const [error, setError] = useState('')
  const [wishlisted, setWishlisted] = useState(false)

  const { id, slug, name } = product
  const variant = product.variants[variantIndex]
  const soldOut = !variant || (variant.stock ?? 1) < 1
  const busy = status === 'adding' || status === 'buying'
  const discount =
    variant?.originalPrice && variant.originalPrice > variant.price
      ? Math.round(((variant.originalPrice - variant.price) / variant.originalPrice) * 100)
      : 0

  useEffect(() => {
    const sync = () => setWishlisted(isProductWishlisted(getWishlistMap(), id, slug))
    sync()
    window.addEventListener('hs_wishlist_updated', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('hs_wishlist_updated', sync)
      window.removeEventListener('storage', sync)
    }
  }, [id, slug])

  /** One pack of the selected size: into the cart, or with Buy Now straight to checkout on its own. */
  const addPack = async (buyNow: boolean) => {
    if (soldOut || busy) return
    setStatus(buyNow ? 'buying' : 'adding')
    setError('')
    if (buyNow) {
      router.push(buyNowUrl({ variantId: variant.id, quantity: 1 }))
      return
    }
    try {
      const result = await addToCart(variant.id, 1)
      if (!result.success) throw new Error(result.error)
      refreshCart()
      setStatus('added')
      setTimeout(() => setStatus((current) => (current === 'added' ? 'idle' : current)), 2000)
    } catch {
      setStatus('idle')
      setError('Could not add to cart. Please try again.')
    }
  }

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-[1.6rem] bg-white shadow-[0_8px_26px_rgba(11,61,11,0.10)]">
      <div className="relative aspect-square overflow-hidden rounded-[1.4rem] bg-white">
        <Link href={`/product/${slug}`} aria-label={name} className="absolute inset-0">
          <Image
            src={product.image}
            alt={`${name} pouch`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-contain p-[9%] transition-transform duration-700 hover:scale-105"
          />
        </Link>
        <button
          type="button"
          onClick={() => setWishlisted(toggleWishlistProduct(id, slug))}
          aria-pressed={wishlisted}
          aria-label={wishlisted ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
          className="absolute right-0 top-0 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-forest sm:right-1.5 sm:top-1.5 sm:bg-white/90 sm:shadow-sm"
        >
          <Heart className={`h-6 w-6 ${wishlisted ? 'fill-gold text-gold' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-2.5 pt-2 sm:gap-2 sm:p-3 2xl:p-4">
        <div>
          <h3 className="line-clamp-2 text-base font-bold 2xl:text-lg leading-tight text-forest">
            <Link href={`/product/${slug}`}>{name}</Link>
          </h3>
          {product.type && <p className="text-sm text-body">({product.type})</p>}
        </div>

        {/* Phones: pack size dropdown and price share one row */}
        {variant && (
          <div className="flex items-center gap-1.5 sm:hidden">
            <div className="relative w-16 shrink-0">
              <select
                aria-label={`Pack size for ${name}`}
                value={variant.id}
                onChange={(e) => setVariantIndex(product.variants.findIndex((v) => v.id === e.target.value))}
                className="h-11 w-full cursor-pointer appearance-none truncate rounded-xl border border-line bg-white pl-1.5 pr-4 font-semibold text-forest"
              >
                {product.variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <span className="block text-base font-extrabold leading-tight text-forest">₹{variant.price}</span>
              {/* One line only: on very narrow cards the percentage drops out instead of being cut */}
              {discount > 0 && (
                <span className="flex h-4 flex-wrap gap-x-[3px] overflow-hidden text-[0.75rem] leading-4">
                  <span className="text-muted line-through">₹{variant.originalPrice}</span>
                  <span className="font-bold text-leaf">-{discount}%</span>
                </span>
              )}
            </div>
          </div>
        )}

        {product.variants.length > 0 && (
          <div className="hidden gap-1.5 sm:flex" role="group" aria-label="Pack size">
            {product.variants.map((v, i) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={i === variantIndex}
                onClick={() => setVariantIndex(i)}
                className={`min-h-11 min-w-0 lg:min-h-8 flex-1 cursor-pointer whitespace-nowrap rounded-full border px-1 text-xs font-semibold sm:text-sm transition-colors ${
                  i === variantIndex ? 'border-forest bg-forest text-white' : 'border-line text-forest hover:border-leaf'
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        )}

        {variant && (
          <div className="hidden flex-wrap items-center gap-x-2 sm:flex">
            <span className="text-base font-extrabold leading-tight text-forest sm:text-xl">₹{variant.price}</span>
            {discount > 0 && (
              <>
                <span className="text-sm text-muted line-through">₹{variant.originalPrice}</span>
                <span className="whitespace-nowrap text-xs font-bold text-leaf sm:ml-auto">{discount}{tx('% OFF')}</span>
              </>
            )}
          </div>
        )}

        {product.reviewCount > 0 && (
          <p className="flex items-center gap-1.5 text-sm text-body">
            <Star className="h-4 w-4 fill-gold text-gold" />
            <strong>{product.rating.toFixed(1)}</strong>
            <span>
              ({product.reviewCount} {product.reviewCount === 1 ? tx('Review') : tx('Reviews')})
            </span>
          </p>
        )}

        <div className="mt-auto flex gap-2">
          <button
            type="button"
            onClick={() => addPack(false)}
            disabled={soldOut || busy}
            aria-label={`Add ${name} to cart`}
            title="Add to Cart"
            className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors disabled:cursor-default disabled:opacity-60 ${
              status === 'added' ? 'border-leaf bg-leaf text-white' : 'border-forest text-forest hover:bg-page'
            }`}
          >
            {status === 'adding' ? <Loader2 className="h-5 w-5 animate-spin" /> : status === 'added' ? <Check className="tick-pop h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => addPack(true)}
            disabled={soldOut || busy}
            className="flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-forest px-2 text-sm font-bold text-white transition-colors hover:bg-forest-soft disabled:cursor-default disabled:opacity-60"
          >
            {status === 'buying' && <Loader2 className="h-4 w-4 animate-spin" />}
            {soldOut ? tx('Sold Out') : tx('Buy Now')}
          </button>
        </div>
        <span className="sr-only" role="status">
          {status === 'added' ? `${name} added to cart` : ''}
        </span>
        {error && (
          <p role="alert" className="text-sm font-medium text-rose-700">
            {error}
          </p>
        )}
      </div>
    </article>
  )
}
