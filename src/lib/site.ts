import { cache } from 'react'
import type { Metadata } from 'next'
import { loadContent } from '@/lib/contentStore'
import { mergeHomeContent } from '@/lib/homeContent'
import { mergeSiteContent } from '@/lib/siteContent'
import { cleanUiText, makeT } from '@/lib/uiText'

/** Brand, contact details, menu, footer and page texts, as saved in Admin > Website Pages. */
export const getSite = cache(async () => mergeSiteContent(await loadContent()))

export const getHome = cache(async () => mergeHomeContent((await loadContent()).home))

/** Buttons and small labels in server components. Client components use useT(). */
export const getT = cache(async () => makeT(cleanUiText((await loadContent()).uiText)))

type SeoPage = { [K in 'aboutPage' | 'benefitsPage' | 'contactPage' | 'recipesPage' | 'blogPage' | 'shippingPolicy' | 'refundPolicy' | 'privacyPolicy' | 'terms']: K }

export async function pageMetadata(section: keyof SeoPage, path: string): Promise<Metadata> {
  const page = (await getSite())[section]
  return { title: page.seoTitle, description: page.seoDescription, alternates: { canonical: path } }
}
