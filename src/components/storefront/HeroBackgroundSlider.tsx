'use client'

import { useT } from '@/contexts/SiteContext'
import { useState, useEffect, useCallback, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Leaf, ShieldCheck, FlaskConical, LayoutGrid, Sprout, Play, Pause, ChevronLeft, ChevronRight } from 'lucide-react'
import { getDesktopSlideUrl, getMobileSlideUrl } from '@/lib/imageUtils'
import { DEFAULT_BANNER_VISIBILITY, getHeroOverlays } from '@/lib/heroBanner'

export type HeroSlideItem = {
  id: string
  image_url: string
  image_mobile_url?: string
  tag?: string
  title?: string
  subtitle?: string
  button_text?: string
  button_link?: string
  text_mode?: 'global' | 'per_slide'
  is_active?: boolean
}

export type GlobalHeroText = {
  title: string
  subtitle: string
  button_text: string
  button_link: string
}

const DEFAULT_TITLE = "Nature's Superfoods | for a Healthier You"

const FEATURES = [
  { label: '100% Natural', Icon: Leaf },
  { label: 'No Preservatives', Icon: FlaskConical },
  { label: 'Nutrient Rich', Icon: Sprout },
  { label: 'Premium Quality', Icon: ShieldCheck },
]

const CHEVRON =
  'absolute top-1/2 z-30 hidden h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-black/50 text-white transition-colors hover:bg-gold hover:text-forest lg:flex'

export function HeroBackgroundSlider({
  slides,
  textMode = 'per_slide',
  globalText,
  showText = true,
  bannerVisibility = DEFAULT_BANNER_VISIBILITY,
}: {
  slides: HeroSlideItem[]
  textMode?: 'global' | 'per_slide'
  globalText?: GlobalHeroText
  /** Admin switch: false = image-only hero (no text, buttons, badges or dark text scrims). */
  showText?: boolean
  /** Admin slider 0-100: higher = lighter dark overlay, so the banner image is more visible behind the text. */
  bannerVisibility?: number
}) {
  const tx = useT()
  const [currentIndex, setCurrentIndex] = useState(0)
  // The slide that is sliding out, and which way the slides are moving (next = new one enters from the right)
  const [leavingIndex, setLeavingIndex] = useState<number | null>(null)
  const [direction, setDirection] = useState<'next' | 'prev'>('next')
  const [isPaused, setIsPaused] = useState(false)
  const indexRef = useRef(0)
  const progressRef = useRef(0)
  const buttonRef = useRef<HTMLSpanElement>(null)

  // Touch gesture support for mobile devices
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const slideCount = slides.length
  const SLIDE_DURATION = 5000 // 5 seconds per slide

  const goTo = useCallback((target: number, dir: 'next' | 'prev') => {
    if (target === indexRef.current) return
    setLeavingIndex(indexRef.current)
    setDirection(dir)
    indexRef.current = target
    setCurrentIndex(target)
    progressRef.current = 0
  }, [])

  const nextSlide = useCallback(() => {
    if (slideCount <= 1) return
    goTo((indexRef.current + 1) % slideCount, 'next')
  }, [slideCount, goTo])

  const prevSlide = useCallback(() => {
    if (slideCount <= 1) return
    goTo((indexRef.current - 1 + slideCount) % slideCount, 'prev')
  }, [slideCount, goTo])

  // Auto-advance with smooth progress bar
  useEffect(() => {
    if (slideCount <= 1 || isPaused) return

    const stepMs = 50
    const increment = (stepMs / SLIDE_DURATION) * 100

    const timer = setInterval(() => {
      progressRef.current += increment
      if (progressRef.current >= 100) {
        nextSlide()
      }
    }, stepMs)

    return () => clearInterval(timer)
  }, [slideCount, isPaused, nextSlide, SLIDE_DURATION])

  // The main button comes in last, after the new slide's heading and text
  useEffect(() => {
    if (leavingIndex === null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    buttonRef.current?.animate(
      [
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 600, delay: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
    )
  }, [currentIndex, leavingIndex])

  // Touch / Swipe handler
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.x
    const dy = e.changedTouches[0].clientY - start.y
    // A mostly vertical movement is the visitor scrolling the page
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return
    if (dx < 0) nextSlide()
    else prevSlide()
  }

  if (slideCount === 0) return null

  const currentSlide = slides[currentIndex] || slides[0]

  // "Nature's Superfoods | for a Healthier You": the part after the bar is shown in gold italics
  const textOf = (slide: HeroSlideItem) => {
    const perSlide = textMode === 'per_slide'
    const title = (perSlide ? slide.title || globalText?.title : globalText?.title || slide.title) || DEFAULT_TITLE
    const [main, accent] = title.split('|').map((part) => part.trim())
    return {
      tag: slide.tag || 'Premium Edible Seeds',
      main,
      accent,
      subtitle: (perSlide ? slide.subtitle || globalText?.subtitle : globalText?.subtitle || slide.subtitle) || '',
    }
  }
  const { main: titleMain, accent: titleAccent } = textOf(currentSlide)
  const plainTitle = [titleMain, titleAccent].filter(Boolean).join(' ')

  const buttonText =
    textMode === 'per_slide'
      ? currentSlide.button_text || globalText?.button_text || 'Explore Collection'
      : globalText?.button_text || currentSlide.button_text || 'Explore Collection'

  const buttonLink =
    textMode === 'per_slide'
      ? currentSlide.button_link || globalText?.button_link || '/shop'
      : globalText?.button_link || currentSlide.button_link || '/shop'

  // Image-only mode: the slide's own link (set in admin) makes the whole image clickable
  const imageLink = currentSlide.button_link?.trim() || ''

  const overlays = getHeroOverlays(bannerVisibility)

  return (
    <section
      aria-label="Featured"
      className={`relative touch-pan-y touch-pinch-zoom overflow-hidden bg-page ${showText ? '' : 'aspect-[4/5] md:aspect-[16/7]'}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Dark backdrop. It stops 2px early so no dark hairline shows under the cream wave */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0.5 top-0 bg-forest-deep" />

      {/* Slide images: portrait on phones (text sits below the subject), landscape from tablet up */}
      <div className={`absolute inset-x-0 top-0 overflow-hidden md:bottom-0.5 md:aspect-auto ${showText ? 'aspect-[4/5]' : 'bottom-0.5'}`}>
        {slides.map((slide, index) => {
          const isActive = index === currentIndex
          const isLeaving = !isActive && index === leavingIndex
          const motion = isActive ? (leavingIndex === null ? '' : `hero-slide-in-${direction}`) : isLeaving ? `hero-slide-out-${direction}` : ''

          return (
            <div
              key={slide.id || index}
              aria-hidden={!isActive}
              style={isPaused ? ({ '--hero-zoom-state': 'paused' } as React.CSSProperties) : undefined}
              className={`absolute inset-0 ${isActive || isLeaving ? 'hero-zoom' : ''} ${motion} ${isActive ? 'z-10' : isLeaving ? 'pointer-events-none z-[9]' : 'pointer-events-none invisible z-0'}`}
            >
              <Image
                src={getMobileSlideUrl(slide.image_url, slide.image_mobile_url)}
                alt=""
                fill
                priority={index === 0} loading={index === 0 ? undefined : 'eager'}
                sizes="(max-width: 767px) 100vw, 1px"
                className="object-cover object-top md:hidden"
              />
              <Image
                src={getDesktopSlideUrl(slide.image_url)}
                alt=""
                fill
                priority={index === 0} loading={index === 0 ? undefined : 'eager'}
                sizes="(max-width: 767px) 1px, 100vw"
                className="hidden object-cover object-[100%_38%] md:block"
              />
            </div>
          )
        })}
        {showText && (
          <div className="pointer-events-none absolute inset-0 z-10">
            <div className="absolute inset-0 md:hidden" style={{ backgroundImage: overlays.mobile }} />
            <div className="absolute inset-0 hidden md:block" style={{ backgroundImage: overlays.desktop }} />
          </div>
        )}
      </div>

      {showText ? (
        <div className={`relative z-20 container-main ${slideCount > 1 ? 'pb-24' : 'pb-14'} pt-[76vw] md:flex md:min-h-[clamp(480px,43vw,1100px)] md:items-center md:pb-24 md:pt-8`}>
          <div className="md:w-[54%] lg:w-1/2">
            {/* Every slide's text shares one grid cell, so the hero keeps the same height on all slides */}
            <div className="grid">
              {slides.map((slide, index) => {
                const text = textOf(slide)
                const isActive = index === currentIndex
                const Heading = isActive ? 'h1' : 'div'
                return (
                  <div key={slide.id || index} aria-hidden={!isActive} className={`[grid-area:1/1] ${isActive ? 'hero-text' : 'invisible'}`}>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-light sm:text-sm">{text.tag}</p>
                    <Heading className="mt-2 font-serif text-[clamp(2.5rem,1.7rem+3vw,6rem)] font-bold leading-[1.04] text-white">
                      <span className="block max-w-[11ch]">{text.main}</span>
                      {text.accent && <span className="block text-[0.82em] italic text-gold-light">{text.accent}</span>}
                    </Heading>
                    {text.subtitle && (
                      <p className="text-base mt-4 max-w-[46ch] leading-relaxed text-on-dark md:max-w-[28ch] lg:text-lg xl:max-w-[34ch]">{text.subtitle}</p>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="mt-6 flex flex-wrap gap-3 sm:gap-4">
              <span ref={buttonRef} className="hero-button inline-flex">
              <Link
                href={buttonLink}
                className="inline-flex min-h-12 items-center gap-3 rounded-full bg-gold px-6 text-base font-bold text-forest transition-colors hover:bg-gold-light sm:px-8"
              >
                {buttonText}
              </Link>
              </span>
              <Link
                href="/#shop-by-category"
                className="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-white/70 px-5 text-base font-semibold text-white transition-colors hover:bg-white hover:text-forest sm:px-7"
              >
                <LayoutGrid className="h-5 w-5" />
                {tx('Our Range')}
              </Link>
            </div>
            <ul className="mt-7 grid grid-cols-4 gap-2 sm:flex sm:gap-[clamp(0.75rem,1.4vw,2rem)]">
              {FEATURES.map(({ label, Icon }) => (
                <li key={label} className="flex flex-col items-center gap-1.5 text-center text-xs font-medium leading-tight text-white sm:flex-row sm:text-left sm:text-sm">
                  <Icon className="h-6 w-6 shrink-0 text-gold-light sm:h-7 sm:w-7" strokeWidth={1.5} />
                  <span className="sm:max-w-[11ch]">{tx(label)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <h1 className="sr-only">{plainTitle}</h1>
      )}

      {!showText && imageLink && (
        <Link
          href={imageLink}
          aria-label={`Open: ${plainTitle}`}
          className="absolute inset-0 z-20 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-gold"
        />
      )}

      {/* Cream wave that leads into the page */}
      <svg viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 -bottom-px z-20 h-8 w-full md:h-[72px]">
        <path d="M0 90 C240 90 420 70 700 44 C960 20 1180 4 1440 30 L1440 90 Z" fill="var(--color-page)" />
      </svg>

      {slideCount > 1 && (
        <>
          {/* Chevrons on laptops and up. Phones and tablets swipe. */}
          <button type="button" onClick={prevSlide} aria-label="Previous slide" className={`${CHEVRON} left-3 2xl:left-6`}>
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button type="button" onClick={nextSlide} aria-label="Next slide" className={`${CHEVRON} right-3 2xl:right-6`}>
            <ChevronRight className="h-6 w-6" />
          </button>

          <div className="absolute inset-x-0 bottom-9 z-30 flex items-center justify-center md:bottom-12">
            {slides.map((slide, index) => (
              <button
                key={slide.id || index}
                type="button"
                onClick={() => goTo(index, index > currentIndex ? 'next' : 'prev')}
                aria-label={`Show slide ${index + 1} of ${slideCount}`}
                aria-current={index === currentIndex}
                className="flex h-11 min-w-8 cursor-pointer items-center justify-center"
              >
                <span className={`h-2 rounded-full transition-all duration-300 ${index === currentIndex ? 'w-7 bg-gold' : 'w-2 bg-white/60'}`} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-label={isPaused ? 'Resume autoplay' : 'Pause autoplay'}
              className="flex h-11 w-11 cursor-pointer items-center justify-center text-white/80 hover:text-white"
            >
              {isPaused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4 fill-current" />}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
