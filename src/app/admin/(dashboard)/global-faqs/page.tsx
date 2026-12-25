import { requireAdmin } from '@/lib/adminAuth'
import { getGlobalFaqs, getGlobalFaqUsage } from '@/actions/global_faqs'
import { HomeSectionPreview } from '@/components/admin/HomeSectionPreview'
import { getHome } from '@/lib/site'
import { LivePreview } from '@/components/admin/LivePreview'
import { GlobalFaqsEditor } from '@/components/admin/GlobalFaqsEditor'

export const metadata = {
  title: 'Global FAQs | Admin Dashboard',
}

export const dynamic = 'force-dynamic'

export default async function GlobalFaqsPage() {
  await requireAdmin()
  const [{ data: initialFaqs }, usage, home] = await Promise.all([getGlobalFaqs(), getGlobalFaqUsage(), getHome()])

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Global FAQs</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage the universal frequently asked questions that apply to your store.
        </p>
      </div>

      <LivePreview path="/" anchor="faqs" version={JSON.stringify(initialFaqs)}>
        <HomeSectionPreview home={home} section="faq" />
        <div className="bg-white p-4 shadow-sm ring-1 ring-gray-900/5 sm:rounded-xl sm:p-6">
          <GlobalFaqsEditor initialFaqs={initialFaqs || []} usage={usage} />
        </div>
      </LivePreview>
    </div>
  )
}
