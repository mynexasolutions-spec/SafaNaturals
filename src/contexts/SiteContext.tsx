'use client'

import { createContext, useContext, useMemo } from 'react'
import { SITE_DEFAULTS, type SiteContent } from '@/lib/siteContent'
import { makeT, type UiText } from '@/lib/uiText'

/** The part of the site content that client components need on every page. */
export type SharedSite = Pick<SiteContent, 'brand' | 'contact' | 'header' | 'productPage' | 'moreSeedsCard'>

const SiteContext = createContext<{ site: SharedSite; texts: UiText }>({ site: SITE_DEFAULTS, texts: {} })

export function SiteProvider({ site, texts, children }: { site: SharedSite; texts: UiText; children: React.ReactNode }) {
  const value = useMemo(() => ({ site, texts }), [site, texts])
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

export const useSite = () => useContext(SiteContext).site

export function useT() {
  const { texts } = useContext(SiteContext)
  return useMemo(() => makeT(texts), [texts])
}
