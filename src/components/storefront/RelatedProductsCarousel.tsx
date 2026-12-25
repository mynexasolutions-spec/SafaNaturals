'use client'

import { useT } from '@/contexts/SiteContext'
import { useRef, useState, useEffect } from 'react'
import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import type { CardProduct } from '@/lib/productCard'
import { ProductCard } from '@/components/storefront/ProductCard'

export function RelatedProductsCarousel({ products }: { products: CardProduct[] }) {
  const tx = useT()
  const carouselRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  const checkScroll = () => {
    if (!carouselRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current
    setCanScrollLeft(scrollLeft > 8)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 8)
  }

  useEffect(() => {
    checkScroll()
    const container = carouselRef.current
    if (!container) return

    const handleResize = () => checkScroll()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [products])

  const scroll = (direction: 'left' | 'right') => {
    if (!carouselRef.current) return
    const container = carouselRef.current
    const firstItem = container.firstElementChild as HTMLElement
    const cardWidth = firstItem ? firstItem.offsetWidth + 12 : 240
    // Scroll 1 card on mobile, 2 cards on tablet/desktop
    const scrollStep = typeof window !== 'undefined' && window.innerWidth < 640 ? cardWidth : cardWidth * 2

    container.scrollBy({
      left: direction === 'left' ? -scrollStep : scrollStep,
      behavior: 'smooth',
    })
  }

  if (!products || products.length === 0) return null

  return (
    <div className="mt-10 sm:mt-12 border-t border-line pt-6 sm:pt-8 pb-6">
      {/* ── Carousel Header with Title, View All & Navigation Buttons ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6 sm:mb-10">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-text mb-1">
            <Sparkles className="w-3 h-3" />
            <span>{tx('Recommended for You')}</span>
          </div>
          <h3 className="font-serif text-2xl sm:text-3xl font-bold text-forest leading-tight">
            {tx('You May Also Like')}
          </h3>
        </div>

        {/* Right side: View All + Carousel Buttons */}
        <div className="flex items-center justify-between sm:justify-end gap-3">
          <Link
            href="/shop"
            className="text-xs sm:text-sm font-bold text-gold-text hover:text-gold-text hover:underline transition-colors"
          >
            {tx('View All Seeds')}
          </Link>

          {/* Only shown when there is something to scroll to */}
          <div className={`items-center gap-1.5 ${canScrollLeft || canScrollRight ? 'flex' : 'hidden'}`}>
            <button
              type="button"
              onClick={() => scroll('left')}
              disabled={!canScrollLeft}
              aria-label="Previous products"
              className="h-11 px-4 text-sm font-bold rounded-[5px] bg-white border border-line hover:bg-tint text-forest hover:text-leaf hover:border-leaf/40 flex items-center justify-center transition-all shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95"
            >
              {tx('Prev')}
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              disabled={!canScrollRight}
              aria-label="Next products"
              className="h-11 px-4 text-sm font-bold rounded-[5px] bg-white border border-line hover:bg-tint text-forest hover:text-leaf hover:border-leaf/40 flex items-center justify-center transition-all shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95"
            >
              {tx('Next')}
            </button>
          </div>
        </div>
      </div>

      {/* Carousel track: about 2 cards on phones, 3 on tablets, 4 from laptop up */}
      <div
        ref={carouselRef}
        data-reveal="group"
        onScroll={checkScroll}
        className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory px-0.5 pb-8 pt-1"
      >
        {products.map((product) => (
          <div
            key={product.id}
            className="shrink-0 snap-start w-[45%] sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-2.25rem)/4)]"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </div>
  )
}

