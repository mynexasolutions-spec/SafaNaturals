'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FolderTree,
  Package,
  Users,
  ShoppingCart,
  MessageSquare,
  Image as ImageIcon,
  Megaphone,
  Truck,
  HelpCircle,
  Star,
  Ticket,
  Mail,
  Clapperboard,
  LayoutTemplate,
  FileText,
  BookOpen,
  UtensilsCrossed,
  Images,
  KeyRound,
  BellRing,
  X,
} from 'lucide-react'
import { useAdminNav } from '@/contexts/AdminNavContext'

const navGroups = [
  {
    label: 'Store',
    items: [
      { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
      { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
      { label: 'Products', href: '/admin/products', icon: Package },
      { label: 'Categories', href: '/admin/categories', icon: FolderTree },
      { label: 'Coupons', href: '/admin/coupons', icon: Ticket },
      { label: 'Delivery Settings', href: '/admin/delivery-settings', icon: Truck },
      { label: 'Email Settings', href: '/admin/email-settings', icon: BellRing },
    ],
  },
  {
    label: 'Website',
    items: [
      { label: 'Home Customization', href: '/admin/home-customization', icon: LayoutTemplate },
      { label: 'Hero Slides', href: '/admin/hero-slides', icon: ImageIcon },
      { label: 'Website Pages', href: '/admin/website-pages', icon: FileText },
      { label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
      { label: 'Recipes', href: '/admin/recipes', icon: UtensilsCrossed },
      { label: 'Blog', href: '/admin/blog', icon: BookOpen },
      { label: 'Reels', href: '/admin/reels', icon: Clapperboard },
      { label: 'Global FAQs', href: '/admin/global-faqs', icon: HelpCircle },
      { label: 'Media Library', href: '/admin/media', icon: Images },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Customers', href: '/admin/customers', icon: Users },
      { label: 'Reviews', href: '/admin/reviews', icon: Star },
      { label: 'Inquiries', href: '/admin/inquiries', icon: MessageSquare },
      { label: 'Subscribers', href: '/admin/subscribers', icon: Mail },
      { label: 'My Account', href: '/admin/my-account', icon: KeyRound },
    ],
  },
]

export default function AdminSidebar({ siteName, icon }: { siteName: string; icon: string }) {
  const pathname = usePathname()
  const { mobileOpen, setMobileOpen, collapsed, setCollapsed } = useAdminNav()

  return (
    <>
      {/* Mobile Backdrop Overlay (Soft forest overlay, no pitch black) */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-forest/40 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Aside (Clean modern warm aesthetic, zero pitch black) */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-line transition-all duration-300 ease-in-out shrink-0 shadow-xs
          lg:static lg:translate-x-0
          ${mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}
          ${collapsed ? 'lg:w-[72px]' : 'lg:w-64'}
          w-72 max-w-[85vw]
        `}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-line shrink-0 bg-page/60">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="relative w-9 h-9 rounded-[5px] overflow-hidden border border-line shrink-0 shadow-2xs bg-page flex items-center justify-center p-0.5">
              <Image
                src={icon}
                alt=""
                fill
                className="object-contain p-0.5"
                sizes="36px"
              />
            </div>
            {(!collapsed || mobileOpen) && (
              <div className="overflow-hidden">
                <p className="font-serif text-forest font-bold text-sm leading-tight truncate">
                  {siteName}
                </p>
                <p className="text-gold-text text-[11px] font-semibold tracking-wider uppercase truncate">
                  Admin Panel
                </p>
              </div>
            )}
          </div>

          {/* Mobile Close Button */}
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 text-muted hover:text-forest rounded-[5px] hover:bg-page transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navGroups.map((group, index) => (
            <div key={group.label} className="space-y-1">
              {!collapsed || mobileOpen ? (
                <p className={`px-3 pb-1 text-xs font-bold text-muted ${index ? 'pt-4' : ''}`}>{group.label}</p>
              ) : (
                index > 0 && <hr className="my-3 border-line" />
              )}
              {group.items.map((item) => {
            const isActive =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href)
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed && !mobileOpen ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-[5px] text-xs sm:text-sm font-semibold transition-all duration-200 group ${
                  isActive
                    ? 'bg-surface text-leaf border-l-4 border-leaf shadow-2xs'
                    : 'text-muted hover:text-forest hover:bg-page'
                }`}
              >
                <Icon
                  className={`w-4.5 h-4.5 shrink-0 ${
                    isActive
                      ? 'text-gold-text'
                      : 'text-muted group-hover:text-forest'
                  }`}
                />
                {(!collapsed || mobileOpen) && <span className="truncate">{item.label}</span>}
              </Link>
            )
              })}
            </div>
          ))}
        </nav>

        {/* Desktop Collapse Toggle */}
        <div className="hidden lg:block p-3 border-t border-line bg-page/40">
          <button
            onClick={() => setCollapsed((prev) => !prev)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-[5px] text-muted hover:text-forest hover:bg-page border border-transparent hover:border-line transition-all duration-200 text-xs font-semibold"
          >
            {collapsed ? (
              <span>Open</span>
            ) : (
              <>
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  )
}
