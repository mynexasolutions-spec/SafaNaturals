'use client'

import type { HeroConfig } from '@/actions/admin/hero'
import { usePreviewDraft } from '@/components/admin/LivePreview'

/** The saved hero settings, so forms that change one part of them can be drawn on top in the preview. */
export function HeroConfigDraft({ config }: { config: HeroConfig }) {
  usePreviewDraft({ content: { hero_config: config } })
  return null
}
