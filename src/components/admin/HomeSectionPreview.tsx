'use client'

import Link from 'next/link'
import { usePreviewDraft } from '@/components/admin/LivePreview'
import { showHomeSection, type HomeContent } from '@/lib/homeContent'

/** For pages that edit the content of one home page section: shows it in the preview even while it is hidden, and says so. */
export function HomeSectionPreview({ home, section }: { home: HomeContent; section: string }) {
  const hidden = home.layout.some((item) => item.id === section && !item.visible)
  usePreviewDraft(hidden ? { content: { home: showHomeSection(home, section) } } : null)

  if (!hidden) return null
  return (
    <p className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
      This section is hidden on the home page right now.{' '}
      <Link href="/admin/home-customization" className="font-bold underline underline-offset-2">
        Show it in Sections &amp; Order
      </Link>
    </p>
  )
}
