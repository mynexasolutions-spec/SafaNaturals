'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { PREVIEW_READY, PREVIEW_REFRESH } from '@/lib/previewShared'

/**
 * Only present inside the admin's live preview. Redraws the page when the admin types, scrolls to the section
 * being edited, and stops links and forms so the preview always stays on the page being edited.
 */
export function PreviewBridge() {
  const router = useRouter()

  useEffect(() => {
    if (window.parent === window) return

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== PREVIEW_REFRESH) return
      if (event.data.refresh) router.refresh()
      const anchor = event.data.anchor
      if (typeof anchor === 'string') {
        if (anchor) document.getElementById(anchor)?.scrollIntoView({ block: 'start', behavior: 'instant' })
        else window.scrollTo({ top: 0, behavior: 'instant' })
      }
    }
    const stopLink = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest?.('a[href]')) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    const stopForm = (event: SubmitEvent) => {
      event.preventDefault()
      event.stopPropagation()
    }

    window.addEventListener('message', onMessage)
    document.addEventListener('click', stopLink, true)
    document.addEventListener('submit', stopForm, true)
    window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin)
    return () => {
      window.removeEventListener('message', onMessage)
      document.removeEventListener('click', stopLink, true)
      document.removeEventListener('submit', stopForm, true)
    }
  }, [router])

  return null
}
