'use client'

import { useState } from 'react'
import { saveSiteSection } from '@/actions/admin/siteContent'
import type { HeroLinkOptions } from '@/actions/admin/hero'
import { ContentEditor } from '@/app/admin/(dashboard)/home-customization/_components/ContentEditor'
import { UI_TEXT_GROUPS } from '@/constants/uiTexts'
import { SITE_DEFAULTS, type SiteContent } from '@/lib/siteContent'
import type { UiText } from '@/lib/uiText'
import { SITE_TABS } from './siteTabs'
import { UiTextPanel } from './UiTextPanel'

export function SiteCustomizer({
  initial,
  linkOptions,
  productPath,
}: {
  initial: SiteContent & { uiText: UiText }
  linkOptions: HeroLinkOptions
  /** Any product page, to preview texts shown on all of them */
  productPath: string
}) {
  const [group, setGroup] = useState(0)
  const tabs = SITE_TABS.map((tab) => {
    const path = tab.key === 'uiText' ? UI_TEXT_GROUPS[group].path : tab.path
    return { ...tab, path: path === '/product' ? productPath : path }
  })

  return (
    <ContentEditor
      tabs={tabs}
      initial={initial}
      templates={SITE_DEFAULTS}
      linkOptions={linkOptions}
      save={saveSiteSection}
      toDraft={(content) => content}
      panels={{
        uiText: (value, onChange) => <UiTextPanel value={value as UiText} onChange={onChange} group={group} onGroupChange={setGroup} />,
      }}
    />
  )
}
