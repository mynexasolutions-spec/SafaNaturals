'use client'

import { useEffect, useRef } from 'react'

/** The number on a cart or wishlist icon. It hops once whenever the count goes up. */
export function CountPop({ count, className }: { count: number; className: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const previous = useRef(count)

  useEffect(() => {
    const grew = count > previous.current
    previous.current = count
    if (!grew || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    ref.current?.animate(
      [{ transform: 'none' }, { transform: 'translateY(-5px) scale(1.35)', offset: 0.35 }, { transform: 'translateY(1px) scale(0.94)', offset: 0.7 }, { transform: 'none' }],
      { duration: 500, easing: 'ease-out' }
    )
  }, [count])

  return (
    <span ref={ref} className={className}>
      {count}
    </span>
  )
}
