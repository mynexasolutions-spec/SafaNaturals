import { JournalListPage } from '@/components/admin/journal/JournalPages'

export const metadata = { title: 'Recipes | Admin Dashboard' }
export const dynamic = 'force-dynamic'

export default function Page() {
  return <JournalListPage table="recipes" />
}
