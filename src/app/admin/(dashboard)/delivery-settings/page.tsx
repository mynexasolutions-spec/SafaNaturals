import { requireAdmin } from '@/lib/adminAuth'
import { getShippingConfig } from '@/actions/shipping'
import { LivePreview } from '@/components/admin/LivePreview'
import { ShippingSettingsClient } from './_components/ShippingSettingsClient'

export const metadata = {
  title: 'Shipping Settings | Admin Dashboard',
}

export const dynamic = 'force-dynamic'

export default async function AdminShippingSettingsPage() {
  await requireAdmin()
  const config = await getShippingConfig()

  return (
    <LivePreview path="/cart">
      <ShippingSettingsClient initialConfig={config} />
    </LivePreview>
  )
}
