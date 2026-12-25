import { requireAdmin } from '@/lib/adminAuth'
import { getHeroLinkOptions } from '@/actions/admin/hero'
import { loadContent } from '@/lib/contentStore'
import { getSite } from '@/lib/site'
import { cleanUiText } from '@/lib/uiText'
import { SiteCustomizer } from './_components/SiteCustomizer'

export const metadata = {
  title: 'Website Pages | Admin Dashboard',
}

export const dynamic = 'force-dynamic'

export default async function AdminWebsitePagesPage() {
  await requireAdmin()
  const [site, content, linkOptions] = await Promise.all([getSite(), loadContent(), getHeroLinkOptions()])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Website Pages</h1>
        <p className="mt-1 text-sm text-stone-500">
          Logo, contact details, menu, footer and the text of every page. The home page is in Home Customization.
        </p>
      </div>

      <SiteCustomizer
        initial={{ ...site, uiText: cleanUiText(content.uiText) }}
        linkOptions={linkOptions}
        productPath={linkOptions.products[0]?.href ?? '/shop'}
      />
    </div>
  )
}
