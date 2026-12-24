'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, Home, LayoutGrid, ShoppingCart, User } from 'lucide-react'
import { useCart } from '@/contexts/CartContext'
import { CountPop } from './CountPop'
import { getWishlistCount } from '@/lib/wishlist'

export function MobileBottomBar() {
  const pathname = usePathname() ?? ''
  const { itemCount } = useCart()
  const [wishlistCount, setWishlistCount] = useState(0)

  useEffect(() => {
    const sync = () => setWishlistCount(getWishlistCount())
    sync()
    window.addEventListener('storage', sync)
    window.addEventListener('hs_wishlist_updated', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('hs_wishlist_updated', sync)
    }
  }, [])

  const items = [
    { name: 'Home', href: '/', Icon: Home, active: pathname === '/', count: 0 },
    { name: 'Shop', href: '/shop', Icon: LayoutGrid, active: pathname === '/shop' || pathname.startsWith('/product'), count: 0 },
    { name: 'Wishlist', href: '/wishlist', Icon: Heart, active: pathname === '/wishlist', count: wishlistCount },
    { name: 'Cart', href: '/cart', Icon: ShoppingCart, active: pathname === '/cart', count: itemCount },
    { name: 'Account', href: '/account', Icon: User, active: pathname.startsWith('/account'), count: 0 },
  ]

  return (
    <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EADBCB] bg-[#FFF8F1] pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-5 px-1 py-1.5">
        {items.map(({ name, href, Icon, active, count }) => (
          <li key={name}>
            <Link href={href} aria-current={active ? 'page' : undefined} className="flex flex-col items-center gap-0.5 text-xs font-semibold text-[#1E120D]">
              <span className={`relative flex h-8 w-14 items-center justify-center rounded-full ${active ? 'bg-[#F2C56B]' : ''}`}>
                <Icon className="h-[22px] w-[22px]" strokeWidth={1.9} />
                {count > 0 && (
                  <CountPop count={count} className="absolute right-1.5 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#1E120D] px-1 text-xs font-bold text-white" />
                )}
              </span>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
