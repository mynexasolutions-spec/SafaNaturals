import { getCurrentAdmin } from '@/lib/adminAuth'
import { ChangePasswordForm } from './_components/ChangePasswordForm'

export const metadata = { title: 'My Account | Admin Dashboard' }
export const dynamic = 'force-dynamic'

export default async function AdminAccountPage() {
  const admin = await getCurrentAdmin()

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">My Account</h1>
        <p className="mt-1 break-all text-sm text-stone-500">Signed in as {admin?.email}</p>
      </div>
      <ChangePasswordForm />
    </div>
  )
}
