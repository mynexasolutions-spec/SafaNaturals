'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

const ZOOM = 2.5

type ProductLightboxProps = {
  images: string[]
  index: number
  productName: string
  onIndexChange: (index: number) => void
  onClose: () => void
}

/**
 * Full-screen gallery on black. Click or tap the photo to zoom in and out: a mouse pans by moving,
 * a finger by dragging. Esc, the close button and a click beside the photo close it.
 */
export function ProductLightbox({ images, index, productName, onIndexChange, onClose }: ProductLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const focusPoint = useRef({ x: 0.5, y: 0.5 })
  const touchStartX = useRef<number | null>(null)
  const [zoomed, setZoomed] = useState(false)
  const count = images.length

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    const previous = document.documentElement.style.overflowY
    document.documentElement.style.overflowY = 'hidden'
    return () => {
      document.documentElement.style.overflowY = previous
    }
  }, [])

  /** Scrolls the enlarged photo so that the point under the cursor stays in view */
  const pan = () => {
    const stage = stageRef.current
    if (!stage) return
    stage.scrollLeft = focusPoint.current.x * (stage.scrollWidth - stage.clientWidth)
    stage.scrollTop = focusPoint.current.y * (stage.scrollHeight - stage.clientHeight)
  }

  useLayoutEffect(() => {
    if (zoomed) pan()
  }, [zoomed])

  const go = (step: number) => {
    if (count < 2) return
    setZoomed(false)
    onIndexChange((index + step + count) % count)
  }

  const setPoint = (clientX: number, clientY: number) => {
    const box = stageRef.current!.getBoundingClientRect()
    focusPoint.current = { x: (clientX - box.left) / box.width, y: (clientY - box.top) / box.height }
  }

  const onStageClick = (e: React.MouseEvent) => {
    if (zoomed) return setZoomed(false)
    const stage = stageRef.current!
    const box = stage.getBoundingClientRect()
    const img = stage.querySelector('img')
    if (img?.naturalWidth) {
      const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight)
      const besideX = Math.abs(e.clientX - box.left - box.width / 2) > (img.naturalWidth * scale) / 2
      const besideY = Math.abs(e.clientY - box.top - box.height / 2) > (img.naturalHeight * scale) / 2
      if (besideX || besideY) return dialogRef.current?.close()
    }
    setPoint(e.clientX, e.clientY)
    setZoomed(true)
  }

  const control = 'flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30'

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${productName} photos`}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1)
        if (e.key === 'ArrowRight') go(1)
      }}
      className="m-0 flex h-dvh max-h-none w-full max-w-none flex-col bg-black p-0 text-white backdrop:bg-black"
    >
      <div className="flex shrink-0 items-center justify-between px-4 py-3">
        <span className="text-base font-semibold tabular-nums" aria-live="polite">
          {index + 1} / {count}
        </span>
        <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close gallery" className={control}>
          <X className="h-6 w-6" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={stageRef}
          data-stage
          onClick={onStageClick}
          onPointerMove={(e) => {
            if (!zoomed || e.pointerType !== 'mouse') return
            setPoint(e.clientX, e.clientY)
            pan()
          }}
          onTouchStart={(e) => {
            touchStartX.current = !zoomed && e.touches.length === 1 ? e.touches[0].clientX : null
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return
            const delta = e.changedTouches[0].clientX - touchStartX.current
            touchStartX.current = null
            if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1)
          }}
          className={`no-scrollbar h-full w-full ${zoomed ? 'cursor-zoom-out overflow-auto' : 'cursor-zoom-in overflow-hidden'}`}
        >
          <div className="relative" style={{ width: `${zoomed ? ZOOM * 100 : 100}%`, height: `${zoomed ? ZOOM * 100 : 100}%` }}>
            <Image
              key={images[index]}
              src={images[index]}
              alt={`${productName} - photo ${index + 1} of ${count}`}
              fill
              sizes="200vw"
              className="object-contain"
              draggable={false}
            />
          </div>
        </div>

        {count > 1 && !zoomed && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={`${control} absolute left-3 top-1/2 -translate-y-1/2 sm:left-6`}>
              <ChevronLeft className="h-7 w-7" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className={`${control} absolute right-3 top-1/2 -translate-y-1/2 sm:right-6`}>
              <ChevronRight className="h-7 w-7" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="no-scrollbar flex shrink-0 gap-2.5 overflow-x-auto px-4 py-4">
          {images.map((url, i) => (
            <button
              key={url}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              onClick={() => {
                setZoomed(false)
                onIndexChange(i)
              }}
              className={`relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-opacity first:ml-auto last:mr-auto ${
                i === index ? 'border-[#E9A93A]' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <Image src={url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </dialog>
  )
}
