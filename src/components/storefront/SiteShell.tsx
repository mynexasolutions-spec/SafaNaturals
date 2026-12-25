import { SiteProvider } from '@/contexts/SiteContext'
import { CornerAccentsProvider } from '@/components/storefront/CornerAccents'
import { PreviewBridge } from '@/components/storefront/PreviewBridge'
import { loadContent } from '@/lib/contentStore'
import { getHome, getSite } from '@/lib/site'
import { getPreviewDraft } from '@/lib/preview'
import { cleanUiText } from '@/lib/uiText'

/** Gives the storefront and the sign-in pages the saved website content. */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [site, home, content, draft] = await Promise.all([getSite(), getHome(), loadContent(), getPreviewDraft()])
  const { brand, contact, header, productPage, moreSeedsCard } = site

  return (
    <SiteProvider site={{ brand, contact, header, productPage, moreSeedsCard }} texts={cleanUiText(content.uiText)}>
      <CornerAccentsProvider accents={home.accents}>
        {children}
        {draft && <PreviewBridge />}
      </CornerAccentsProvider>
    </SiteProvider>
  )
}
