import { getSite } from '@/lib/site'
import { AdminLoginForm } from './_components/AdminLoginForm'

export const metadata = { title: 'Admin Login' }
export const dynamic = 'force-dynamic'

export default async function AdminLoginPage() {
  const { brand } = await getSite()
  return <AdminLoginForm siteName={brand.siteName} icon={brand.iconImage} />
}
