'use client'

import { Children, useCallback, useEffect, useRef, useState } from 'react'

/** Swipeable row with Prev/Next and dots. Controls only appear when there is something to scroll. */
export function SnapCarousel({ label, itemClassName, children }: { label: string; itemClassName: string; children: React.ReactNode }) {
  const trackRef = useRef<HTMLUListElement>(null)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(0)

  const measure = useCallback(() => {
    const track = trackRef.current
    const first = track?.firstElementChild as HTMLElement | null
    if (!track || !first) return
    const step = first.offsetWidth + parseFloat(getComputedStyle(track).columnGap || '0')
    const maxScroll = track.scrollWidth - track.clientWidth
    setPages(maxScroll > 4 ? Math.ceil((maxScroll - 4) / step) + 1 : 1)
    setPage(maxScroll - track.scrollLeft < 4 && maxScroll > 4 ? Math.ceil((maxScroll - 4) / step) : Math.round(track.scrollLeft / step))
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    return () => observer.disconnect()
  }, [measure])

  const goTo = (index: number) => {
    const track = trackRef.current
    const target = track?.children[index] as HTMLElement | undefined
    if (track && target) track.scrollTo({ left: target.offsetLeft - track.offsetLeft, behavior: 'smooth' })
  }

  const control = 'min-h-11 cursor-pointer rounded-full px-4 text-sm font-bold text-[#1E120D] hover:bg-[#F8E3CC] disabled:cursor-default disabled:opacity-40'

  return (
    <div role="region" aria-label={label}>
      <ul
        ref={trackRef}
        data-reveal="group"
        onScroll={measure}
        className={`hide-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-5 pt-1 sm:gap-4 lg:gap-6 ${pages === 1 ? 'md:justify-center' : ''}`}
      >
        {Children.map(children, (child) => (
          <li className={`shrink-0 snap-start ${itemClassName}`}>{child}</li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button type="button" disabled={page === 0} onClick={() => goTo(page - 1)} className={control}>
            Prev
          </button>
          <div className="flex">
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} type="button" onClick={() => goTo(i)} aria-label={`Go to item ${i + 1}`} aria-current={i === page} className="cursor-pointer p-1.5">
                <span className={`block h-2 rounded-full transition-all ${i === page ? 'w-5 bg-[#1E120D]' : 'w-2 bg-[#C9A98C]'}`} />
              </button>
            ))}
          </div>
          <button type="button" disabled={page >= pages - 1} onClick={() => goTo(page + 1)} className={control}>
            Next
          </button>
        </div>
      )}
    </div>
  )
}
