import { requireAdmin } from '@/lib/adminAuth'
import { getAnnouncement } from '@/actions/admin/announcements'
import { LivePreview } from '@/components/admin/LivePreview'
import { AnnouncementForm } from './_components/AnnouncementForm'

export const metadata = {
  title: 'Announcements | Admin Dashboard',
}

export const dynamic = 'force-dynamic'

export default async function AdminAnnouncementsPage() {
  await requireAdmin()
  const announcement = await getAnnouncement()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Announcement Banner</h1>
        <p className="text-sm text-stone-500 mt-1">
          Manage the global announcement banner that appears at the very top of the storefront.
        </p>
      </div>

      <LivePreview path="/">
        <AnnouncementForm
          id={announcement?.id ?? 'preview'}
          initialMessage={announcement?.message || ''}
          initialIsActive={announcement?.is_active || false}
        />
      </LivePreview>
    </div>
  )
}
