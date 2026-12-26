import { MediaLibrary } from '@/components/admin/MediaLibrary'

export const metadata = { title: 'Media Library | Admin Dashboard' }

export default function AdminMediaPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Media Library</h1>
        <p className="mt-1 text-sm text-stone-500">The images on your website, newest first. Uploads that are not used anywhere are listed separately.</p>
      </div>
      <MediaLibrary />
    </div>
  )
}
