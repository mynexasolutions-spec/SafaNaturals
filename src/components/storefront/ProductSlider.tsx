'use client'

import { Children, useCallback, useEffect, useRef, useState } from 'react'

const AUTO_SLIDE_MS = 5000
/** After a touch the row stays still this long before it starts moving by itself again */
const REST_AFTER_TOUCH_MS = 8000

/**
 * A swipeable row of cards that moves on by itself: two at a time on phones,
 * three on tablets, four from laptop up. It rests while the mouse is over it.
 */
export function ProductSlider({ label, children }: { label: string; children: React.ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const restUntil = useRef(0)
  const hovered = useRef(false)
  const count = Children.count(children)
  const [position, setPosition] = useState(0)
  /** How many places the row can stop at. Measured, because the number of visible cards depends on the screen. */
  const [positions, setPositions] = useState(Math.max(count - 1, 1))

  /** Width of one card plus the gap, or 0 when every card already fits */
  const stepSize = useCallback(() => {
    const track = trackRef.current
    const [first, second] = track ? (Array.from(track.children) as HTMLElement[]) : []
    if (!track || !first || !second || track.scrollWidth - track.clientWidth < 8) return 0
    return second.offsetLeft - first.offsetLeft
  }, [])

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current
      const step = stepSize()
      if (track && step) track.scrollTo({ left: index * step, behavior: 'smooth' })
    },
    [stepSize]
  )

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const measure = () => {
      const step = stepSize()
      setPositions(step ? Math.round((track.scrollWidth - track.clientWidth) / step) + 1 : 1)
      setPosition(step ? Math.round(track.scrollLeft / step) : 0)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    return () => observer.disconnect()
  }, [stepSize, count])

  const rest = () => {
    restUntil.current = Date.now() + REST_AFTER_TOUCH_MS
  }

  useEffect(() => {
    const track = trackRef.current
    if (!track || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let onScreen = false
    const observer = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting), { threshold: 0.4 })
    observer.observe(track)

    const timer = setInterval(() => {
      const step = stepSize()
      // Never move while the visitor is choosing a pack size or tabbing through the cards
      const inUse = track.querySelector('select:focus, :focus-visible')
      if (!step || !onScreen || hovered.current || document.hidden || Date.now() < restUntil.current || inUse) return
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8
      goTo(atEnd ? 0 : Math.round(track.scrollLeft / step) + 1)
    }, AUTO_SLIDE_MS)

    return () => {
      clearInterval(timer)
      observer.disconnect()
    }
  }, [goTo, stepSize])

  return (
    <div role="region" aria-label={label}>
      <div
        ref={trackRef}
        data-reveal="group"
        onTouchStart={rest}
        onTouchEnd={rest}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') hovered.current = true
        }}
        onPointerLeave={() => {
          hovered.current = false
        }}
        onScroll={() => {
          const step = stepSize()
          if (step) setPosition(Math.round(trackRef.current!.scrollLeft / step))
        }}
        className="hide-scrollbar -mx-2 flex snap-x snap-mandatory scroll-px-2 gap-[var(--gap)] overflow-x-auto overscroll-x-contain px-2 pb-8 pt-1 [--gap:0.75rem] [--per-view:2] sm:[--gap:1rem] sm:[--per-view:3] lg:[--per-view:4] 2xl:[--gap:1.5rem] [&>*]:h-auto [&>*]:w-[calc((100%_-_(var(--per-view)_-_1)_*_var(--gap))_/_var(--per-view))] [&>*]:shrink-0 [&>*]:snap-start"
      >
        {children}
      </div>
      {positions > 1 && (
        <div className="flex justify-center">
          {Array.from({ length: positions }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                rest()
                goTo(i)
              }}
              aria-label={`Show products from ${i + 1}`}
              aria-current={i === position}
              className="flex h-11 min-w-8 cursor-pointer items-center justify-center"
            >
              <span className={`h-2 rounded-full transition-all duration-300 ${i === position ? 'w-7 bg-forest' : 'w-2 bg-line-strong'}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
