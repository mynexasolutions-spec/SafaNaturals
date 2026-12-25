import { JournalFormPage } from '@/components/admin/journal/JournalPages'

export const metadata = { title: 'Edit Article | Admin Dashboard' }
export const dynamic = 'force-dynamic'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <JournalFormPage table="blog_posts" id={(await params).id} />
}
