'use client'

import { useEffect } from 'react'

const SOFT = 'cubic-bezier(0.22, 1, 0.36, 1)'
const STAGGER_MS = 100
/** A long row never makes the visitor wait longer than this for its last item */
const MAX_DELAY_MS = 500

type Item = { el: HTMLElement; photo: boolean }

const RISE: Keyframe[] = [
  { opacity: 0, transform: 'translateY(20px)' },
  { opacity: 1, transform: 'none' },
]
// Ends 60px outside the frame so the photo's shadow is not cut off
const CURTAIN: Keyframe[] = [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(-60px)' }]
const SETTLE: Keyframe[] = [{ transform: 'scale(1.08)' }, { transform: 'none' }]

/** Paused on their first frame, which is what hides the item until it is played */
function prepare({ el, photo }: Item) {
  const make = (target: Element, frames: Keyframe[], duration: number) => {
    const animation = target.animate(frames, { duration, easing: SOFT, fill: 'backwards' })
    animation.pause()
    return animation
  }
  if (!photo) return [make(el, RISE, 600)]
  const image = el.querySelector('img')
  return [make(el, CURTAIN, 1000), ...(image ? [make(image, SETTLE, 1400)] : [])]
}

/** Fetches a photo into the cache. The page's own <img> is left alone: changing it before React hydrates causes a mismatch warning. */
function preload({ sizes, srcset, src }: HTMLImageElement) {
  const copy = new Image()
  copy.sizes = sizes
  copy.srcset = srcset
  copy.src = src
}

/**
 * Reveals marked parts of the page once, as they scroll into view:
 *   data-reveal="up"      the element rises and fades in
 *   data-reveal="each"    each child does, one after the other
 *   data-reveal="group"   same, but the whole row starts together (sideways sliders)
 *   data-reveal="photo"   the photo opens like a curtain
 *   data-reveal="photos"  each child photo does
 * Only items below the screen are ever hidden, so nothing flickers on load, and without
 * JavaScript or with "reduce motion" the page is simply all visible.
 */
export function ScrollReveal() {
  useEffect(() => {
    const main = document.querySelector('main')
    if (!main || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const watched = new Map<Element, { items: Item[]; hidden: Animation[][] | null }>()

    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0
        for (const { target, isIntersecting, boundingClientRect: box } of entries) {
          const entry = watched.get(target)
          if (!entry) continue
          if (!entry.hidden) {
            // First look: whatever is on screen or already scrolled past stays as it is
            if (box.top >= window.innerHeight) entry.hidden = entry.items.map(prepare)
            else forget(target)
          } else if (isIntersecting) {
            for (const animations of entry.hidden) {
              const delay = Math.min(order++ * STAGGER_MS, MAX_DELAY_MS)
              for (const animation of animations) {
                animation.effect?.updateTiming({ delay })
                animation.play()
              }
            }
            forget(target)
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px' }
    )

    // Browsers do not lazy-load a photo that is still behind its curtain, so fetch it a little early
    const nearby = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue
          target.querySelectorAll('img').forEach(preload)
          nearby.unobserve(target)
        }
      },
      { rootMargin: '1200px 0px' }
    )

    const forget = (target: Element) => {
      observer.unobserve(target)
      nearby.unobserve(target)
      watched.delete(target)
    }

    const watch = (target: Element, items: Item[]) => {
      if (watched.has(target)) return
      watched.set(target, { items, hidden: null })
      observer.observe(target)
      if (items.some((item) => item.photo)) nearby.observe(target)
    }

    const scan = (root: Element) => {
      const marked = [...(root.matches('[data-reveal]') ? [root] : []), ...root.querySelectorAll('[data-reveal]')] as HTMLElement[]
      for (const el of marked) {
        const mode = el.dataset.reveal
        const children = Array.from(el.children) as HTMLElement[]
        if (mode === 'group') watch(el, children.map((child) => ({ el: child, photo: false })))
        else if (mode === 'each' || mode === 'photos') children.forEach((child) => watch(child, [{ el: child, photo: mode === 'photos' }]))
        else watch(el, [{ el, photo: mode === 'photo' }])
      }
    }

    // Pages opened by a link, and parts that load late, are picked up as they arrive
    const arrivals = new MutationObserver((records) => {
      for (const target of watched.keys()) if (!target.isConnected) forget(target)
      for (const { addedNodes } of records) addedNodes.forEach((node) => node instanceof Element && scan(node))
    })

    const showAll = () => {
      for (const [target, { hidden }] of watched) {
        hidden?.flat().forEach((animation) => animation.cancel())
        forget(target)
      }
    }

    scan(main)
    arrivals.observe(main, { childList: true, subtree: true })
    window.addEventListener('beforeprint', showAll)
    return () => {
      showAll()
      arrivals.disconnect()
      observer.disconnect()
      nearby.disconnect()
      window.removeEventListener('beforeprint', showAll)
    }
  }, [])

  return null
}
