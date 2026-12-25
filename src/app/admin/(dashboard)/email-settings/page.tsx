import { requireAdmin } from '@/lib/adminAuth'
import { getOrderNotificationEmails } from '@/lib/orderNotifications'
import { OrderEmailsForm } from './_components/OrderEmailsForm'

export const metadata = { title: 'Email Settings | Admin Dashboard' }
export const dynamic = 'force-dynamic'

export default async function EmailSettingsPage() {
  await requireAdmin()
  const emails = await getOrderNotificationEmails()

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Email Settings</h1>
        <p className="mt-1 text-sm text-stone-500">Choose who gets an email when a new order comes in.</p>
      </div>
      <OrderEmailsForm initialEmails={emails} />
    </div>
  )
}
