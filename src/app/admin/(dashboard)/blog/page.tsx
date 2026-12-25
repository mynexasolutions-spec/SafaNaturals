import { JournalListPage } from '@/components/admin/journal/JournalPages'

export const metadata = { title: 'Blog | Admin Dashboard' }
export const dynamic = 'force-dynamic'

export default function Page() {
  return <JournalListPage table="blog_posts" />
}
