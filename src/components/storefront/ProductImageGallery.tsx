'use client'

import { useT } from '@/contexts/SiteContext'
import { useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ProductLightbox } from './ProductLightbox'

type ProductImageGalleryProps = {
  images: { id: string; image_url: string; sort_order: number }[]
  featuredImage: string | null
  productName?: string
}

export function ProductImageGallery({
  images,
  featuredImage,
  productName = 'Product Showcase',
}: ProductImageGalleryProps) {
  const tx = useT()
  // Every image saved for the product: the featured one first, then the rest in admin order, no duplicates
  const gallery = useMemo(() => {
    const urls: string[] = []
    const add = (url?: string | null) => {
      const clean = url?.trim()
      if (clean && !urls.includes(clean)) urls.push(clean)
    }
    add(featuredImage)
    ;[...(images || [])]
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .forEach((img) => add(img.image_url))
    return urls
  }, [images, featuredImage])

  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  /** Cursor position over the photo in percent, while a mouse is hovering it */
  const [zoomAt, setZoomAt] = useState<{ x: number; y: number } | null>(null)
  const touchStartX = useRef<number | null>(null)

  const count = gallery.length
  const current = Math.min(active, Math.max(count - 1, 0))
  const displayImage = gallery[current] ?? null

  const go = (index: number) => {
    if (count < 2) return
    setActive((index + count) % count)
  }

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current == null) return
    const delta = e.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(delta) > 40) go(current + (delta < 0 ? 1 : -1))
  }

  const chevron =
    'absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-forest opacity-0 shadow-md transition-opacity hover:bg-white focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:flex'

  return (
    <div className="w-full space-y-3">
      {/* Main photo: a mouse zooms in on hover, a click opens the full-screen gallery */}
      <div
        className="group relative aspect-square w-full overflow-hidden rounded-[5px] border border-line bg-white shadow-sm"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {displayImage ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            onPointerMove={(e) => {
              if (e.pointerType !== 'mouse') return
              const box = e.currentTarget.getBoundingClientRect()
              setZoomAt({ x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 })
            }}
            onPointerLeave={() => setZoomAt(null)}
            aria-label={`Open ${productName} photos full screen`}
            className="absolute inset-0 cursor-zoom-in"
          >
            <Image
              key={displayImage}
              src={displayImage}
              alt={`${productName} - image ${current + 1} of ${count}`}
              fill
              priority={current === 0}
              className="object-contain p-[5%] transition-transform duration-200 ease-out"
              style={zoomAt ? { transform: 'scale(2)', transformOrigin: `${zoomAt.x}% ${zoomAt.y}%` } : undefined}
              sizes="100vw"
            />
          </button>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-page">
            <span className="text-stone-600 font-medium text-sm">{tx('No Image Available')}</span>
          </div>
        )}

        {/* Chevrons appear on hover or keyboard focus. Touch screens swipe or use the thumbnails. */}
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(current - 1)} aria-label="Previous image" className={`${chevron} left-3`}>
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button type="button" onClick={() => go(current + 1)} aria-label="Next image" className={`${chevron} right-3`}>
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      {open && (
        <ProductLightbox images={gallery} index={current} productName={productName} onIndexChange={setActive} onClose={() => setOpen(false)} />
      )}

      {/* ── Thumbnails: every image of the product ── */}
      {count > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar" role="tablist" aria-label="Product images">
          {gallery.map((url, index) => (
            <button
              key={url}
              type="button"
              role="tab"
              aria-selected={index === current}
              aria-label={`Show image ${index + 1}`}
              onClick={() => setActive(index)}
              className={`relative shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-[5px] overflow-hidden bg-page border-2 transition-all cursor-pointer ${
                index === current
                  ? 'border-leaf shadow-md'
                  : 'border-line opacity-75 hover:opacity-100 hover:border-leaf/50'
              }`}
            >
              <Image src={url} alt={`${productName} thumbnail ${index + 1}`} fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
