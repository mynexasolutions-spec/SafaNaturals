import { JournalFormPage } from '@/components/admin/journal/JournalPages'

export const metadata = { title: 'New Recipe | Admin Dashboard' }
export const dynamic = 'force-dynamic'

export default function Page() {
  return <JournalFormPage table="recipes" />
}
