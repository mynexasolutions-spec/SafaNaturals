import { redirect } from 'next/navigation'
import AdminSidebar from '@/components/admin/Sidebar'
import AdminHeader from '@/components/admin/Header'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import { getSite } from '@/lib/site'

import { AdminNavProvider } from '@/contexts/AdminNavContext'

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  if (!(await isAdminAuthenticated())) {
    redirect('/admin/login')
  }

  const { brand } = await getSite()

  return (
    <AdminNavProvider>
      <div className="flex h-screen overflow-hidden bg-page">
        <AdminSidebar siteName={brand.siteName} icon={brand.iconImage} />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </AdminNavProvider>
  )
}
