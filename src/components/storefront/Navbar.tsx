'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ShoppingCart,
  User,
  Menu,
  X,
  Search,
  Loader2,
  Heart,
  Home,
  LayoutGrid,
  Sparkles,
  Store,
  Package,
  Leaf,
  Phone,
  LogOut,
  MapPin,
  ShieldCheck,
  Truck,
  BookOpen,
  ChefHat,
  type LucideIcon,
} from 'lucide-react'
import { logout } from '@/actions/auth'
import { useCart } from '@/contexts/CartContext'
import { resolveShopCategories, type ShopCategoryInput } from '@/lib/shopCategories'
import { useShippingConfig } from '@/contexts/ShippingConfigContext'
import { shippingCopy } from '@/lib/shippingText'
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from '@/constants/fallbackProducts'
import { ASSETS } from '@/constants/assets'
import { CountPop } from './CountPop'
import { getWishlistCount } from '@/lib/wishlist'

// Fast Local Catalog Index for 0ms Instant Client-Side Search
const LOCAL_SEARCH_INDEX = Object.values(FALLBACK_PRODUCTS).map((p) => {
  const activeVariants = p.product_variants?.filter((v) => v.is_active) || []
  const prices = activeVariants.map((v) => v.price)
  const minPrice = prices.length > 0 ? Math.min(...prices) : null
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    image: p.featured_image_url || '/images/safa/icon.png',
    price: minPrice,
    searchString: `${p.name} ${p.short_description} ${p.slug}`.toLowerCase(),
  }
})

// Bilingual seed keywords mapping for instant 0ms matching
const BILINGUAL_SYNONYMS: Record<string, string[]> = {
  kaddu: ['pumpkin'],
  pumpkin: ['pumpkin'],
  chia: ['chia'],
  surajmukhi: ['sunflower'],
  sunflower: ['sunflower'],
  beej: ['seeds'],
}

function searchCatalogInstantly(rawQuery: string) {
  if (!rawQuery || !rawQuery.trim()) return []
  const q = rawQuery.trim().toLowerCase()
  
  const terms = new Set<string>([q])
  for (const [key, synonyms] of Object.entries(BILINGUAL_SYNONYMS)) {
    if (q.includes(key) || key.includes(q)) {
      synonyms.forEach((s) => terms.add(s.toLowerCase()))
    }
  }

  return LOCAL_SEARCH_INDEX.filter((item) => {
    for (const term of terms) {
      if (item.searchString.includes(term)) return true
    }
    return false
  }).slice(0, 6)
}

const NAV_LINKS = [
  { name: 'Home', href: '/' },
  { name: 'Shop', href: '/shop' },
  { name: 'About', href: '/about' },
  { name: 'Benefits', href: '/benefits' },
  { name: 'Recipes', href: '/recipes' },
  { name: 'Blog', href: '/blog' },
  { name: 'Contact', href: '/contact' },
]

export function Navbar({
  isLoggedIn = false,
  user = null,
  categories = [],
}: {
  isLoggedIn?: boolean
  user?: { name: string; email: string; role?: string } | null
  categories?: ShopCategoryInput[]
}) {
  const resolvedShopCategories = resolveShopCategories(categories.length > 0 ? categories : FALLBACK_CATEGORIES)

  const { itemCount } = useCart()
  const shipping = shippingCopy(useShippingConfig())
  const pathname = usePathname()
  const router = useRouter()

  // State Management
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [categoriesDropdownOpen, setCategoriesDropdownOpen] = useState(false)
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [wishlistCount, setWishlistCount] = useState(0)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
    } catch (err: any) {
      if (err?.message?.includes('NEXT_REDIRECT') || err?.digest?.includes('NEXT_REDIRECT')) {
        return
      }
    } finally {
      setIsLoggingOut(false)
    }
  }

  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchContainerRef = useRef<HTMLDivElement>(null)

  // Live Search State
  const [desktopSearchQuery, setDesktopSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)

  // Client hydration check
  useEffect(() => {
    setMounted(true)
  }, [])

  // Live Wishlist Count Sync (Local Storage & Custom Event with Canonical Deduplication)
  useEffect(() => {
    const updateWishlistCount = () => {
      setWishlistCount(getWishlistCount())
    }

    updateWishlistCount()
    window.addEventListener('storage', updateWishlistCount)
    window.addEventListener('hs_wishlist_updated', updateWishlistCount)
    return () => {
      window.removeEventListener('storage', updateWishlistCount)
      window.removeEventListener('hs_wishlist_updated', updateWishlistCount)
    }
  }, [])

  // Instant Search Handler (0ms instant response)
  const handleSearchChange = (val: string) => {
    setDesktopSearchQuery(val)
    const trimmed = val.trim()
    if (trimmed.length >= 1) {
      setShowSuggestions(true)
      // 0ms instant local results
      const instantResults = searchCatalogInstantly(trimmed)
      setSearchResults(instantResults)
    } else {
      setSearchResults([])
      setShowSuggestions(false)
    }
  }

  // Live Search Background Sync (updates if backend has more products)
  useEffect(() => {
    const trimmed = desktopSearchQuery.trim()
    if (!trimmed) {
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`)
        const json = await res.json()
        if (json.results && json.results.length > 0) {
          setSearchResults(json.results)
        }
      } catch {
        // Keep existing instant results
      } finally {
        setIsSearching(false)
      }
    }, 120)

    return () => clearTimeout(timer)
  }, [desktopSearchQuery])

  // Close search suggestions on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setCategoriesDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close mobile drawer and search on route change
  useEffect(() => {
    setMobileMenuOpen(false)
    setMobileSearchOpen(false)
    setCategoriesDropdownOpen(false)
    setShowSuggestions(false)
  }, [pathname])

  // Scroll to top when clicking Home / Brand Logo
  const handleHomeClick = (e: React.MouseEvent) => {
    if (pathname === '/') {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  // Body scroll lock on mobile drawer & mobile search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false)
        setMobileSearchOpen(false)
      }
    }
    if (mobileMenuOpen || mobileSearchOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileMenuOpen, mobileSearchOpen])

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#1A0F0A] text-white shadow-[0_4px_20px_rgba(0,0,0,0.25)]">
        <nav aria-label="Main" className="container-main grid h-[var(--header-height)] grid-cols-[1fr_auto_1fr] items-center lg:grid-cols-[auto_1fr_auto]">
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:text-[#F2C56B] cursor-pointer lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
          >
            <Menu className="h-7 w-7" />
          </button>

          <Link href="/" onClick={handleHomeClick} aria-label="SAFA Naturals home" className="-translate-x-3 lg:-translate-x-[var(--logo-shift)]">
            <Image src={ASSETS.logoLight} alt="SAFA Naturals" width={190} height={66} priority className="h-[clamp(54px,5vw,88px)] w-auto lg:max-xl:h-12" />
          </Link>

          <ul className="hidden items-center justify-center gap-1 lg:flex xl:gap-2">
            {NAV_LINKS.map((link) => {
              const active = link.href === '/' ? pathname === '/' : pathname?.startsWith(link.href)
              const className = `inline-flex min-h-11 items-center rounded-full px-3 text-[clamp(0.95rem,0.9rem+0.2vw,1.125rem)] font-semibold transition-colors xl:px-[clamp(1rem,1.3vw,1.75rem)] ${
                active ? 'bg-[#E9A93A] text-[#1E120D]' : 'text-white hover:text-[#F2C56B]'
              }`
              if (link.href !== '/shop') {
                return (
                  <li key={link.name}>
                    <Link href={link.href} onClick={link.href === '/' ? handleHomeClick : undefined} aria-current={active ? 'page' : undefined} className={className}>
                      {link.name}
                    </Link>
                  </li>
                )
              }
              return (
                <li key={link.name} className="relative" onMouseEnter={() => setCategoriesDropdownOpen(true)} onMouseLeave={() => setCategoriesDropdownOpen(false)}
                  onFocus={() => setCategoriesDropdownOpen(true)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) setCategoriesDropdownOpen(false)
                  }}
                >
                  <div ref={dropdownRef}>
                    <Link href="/shop" aria-current={active ? 'page' : undefined} className={className}>
                      Shop
                    </Link>
                    {categoriesDropdownOpen && (
                      <div className="absolute left-0 top-full z-50 pt-2">
                        <ul className="w-72 rounded-2xl bg-[#FFF8F1] p-2 text-[#1E120D] shadow-2xl">
                          {resolvedShopCategories.map((cat) => (
                            <li key={cat.slug}>
                              <Link
                                href={cat.href}
                                onClick={() => setCategoriesDropdownOpen(false)}
                                className="flex items-center gap-3 rounded-xl p-2 font-semibold transition-colors hover:bg-[#F8E3CC]"
                              >
                                <Image src={cat.image} alt="" width={48} height={42} className="h-11 w-12 object-contain" />
                                {cat.name}
                              </Link>
                            </li>
                          ))}
                          <li>
                            <Link
                              href="/shop"
                              onClick={() => setCategoriesDropdownOpen(false)}
                              className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-[#1E120D] p-3 text-sm font-bold text-white hover:bg-[#3A2015]"
                            >
                              View all products
                            </Link>
                          </li>
                        </ul>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="flex items-center justify-end lg:gap-1">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(true)
                setShowSuggestions(true)
              }}
              className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:text-[#F2C56B] cursor-pointer"
              aria-label="Search"
            >
              <Search className="h-6 w-6" />
            </button>
            <Link href="/wishlist" aria-label={`Wishlist, ${wishlistCount} items`} className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:text-[#F2C56B] relative !hidden lg:!flex">
              <Heart className="h-6 w-6" />
              {wishlistCount > 0 && <CountBadge count={wishlistCount} />}
            </Link>
            <Link href={isLoggedIn ? '/account' : '/login'} aria-label={isLoggedIn ? 'My account' : 'Sign in'} className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:text-[#F2C56B] !hidden lg:!flex">
              <User className="h-6 w-6" />
            </Link>
            <Link href="/cart" aria-label={`Cart, ${itemCount} items`} className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:text-[#F2C56B] relative">
              <ShoppingCart className="h-6 w-6" />
              <CountBadge count={itemCount} />
            </Link>
          </div>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════════════════════════
          Mobile Live Search Portal Modal
         ═══════════════════════════════════════════════════════════════════════════════ */}
      {mounted && mobileSearchOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] animate-in fade-in duration-200">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileSearchOpen(false)}
          />

          <div className="fixed top-0 inset-x-0 bg-[#FDF6EF] text-[#1E120D] p-4 shadow-2xl z-[100000] border-b border-[#EDE4D9]">
            <div className="flex items-center gap-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (desktopSearchQuery.trim()) {
                    setMobileSearchOpen(false)
                    router.push(`/shop?q=${encodeURIComponent(desktopSearchQuery.trim())}`)
                  }
                }}
                className="flex-1 relative flex items-center"
              >
                <button
                  type="submit"
                  className="absolute left-2.5 p-1 text-[#9A5F08] hover:text-[#3A2015] cursor-pointer"
                  title="Search"
                >
                  <Search className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  autoFocus
                  autoComplete="off"
                  value={desktopSearchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search pumpkin, chia, sunflower..."
                  className="w-full pl-9 pr-9 py-2.5 rounded-[5px] bg-white border border-[#EDE4D9] text-base text-[#1E120D] placeholder-[#6E5951] focus:outline-none focus:ring-2 focus:ring-[#9A5F08]/25"
                />
                {isSearching ? (
                  <Loader2 className="w-4 h-4 text-[#9A5F08] animate-spin absolute right-3 pointer-events-none" />
                ) : desktopSearchQuery && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    className="absolute right-3 text-[#6E5951] hover:text-[#1E120D] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </form>

              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                className="p-2 text-[#1E120D] hover:text-[#9A5F08] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {/* Live Search Suggestions Dropdown */}
            {desktopSearchQuery.trim().length >= 1 && (
              <div className="mt-3 bg-white rounded-[5px] text-[#1E120D] overflow-hidden shadow-xl border border-[#EDE4D9] max-h-72 overflow-y-auto">
                {searchResults.length === 0 && !isSearching ? (
                  <div className="p-4 text-center text-xs text-[#7A6458]">
                    No products found for &ldquo;<strong>{desktopSearchQuery}</strong>&rdquo;
                  </div>
                ) : (
                  <div className="divide-y divide-[#EDE4D9]">
                    {searchResults.map((item) => (
                      <Link
                        key={item.id}
                        href={`/product/${item.slug}`}
                        onClick={() => {
                          setMobileSearchOpen(false)
                          setDesktopSearchQuery('')
                        }}
                        className="flex items-center gap-3 p-2.5 hover:bg-[#FDF6EF] transition-colors"
                      >
                        <div className="w-10 h-10 relative rounded-[5px] overflow-hidden bg-[#FDF6EF] shrink-0 border border-[#EDE4D9]">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-[#1E120D] truncate">
                            {item.name}
                          </h4>
                          {item.price && (
                            <p className="text-xs font-bold text-[#3A2015]">
                              From ₹{item.price}
                            </p>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════════
          Mobile Drawer Portal
         ═══════════════════════════════════════════════════════════════════════════════ */}
      {mounted && mobileMenuOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] lg:hidden animate-in fade-in duration-200">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Container */}
          <div className="fixed inset-y-0 left-0 z-[100000] flex w-[88%] max-w-[360px] flex-col overflow-hidden rounded-r-3xl bg-[#FDF6EF] text-[#1E120D] shadow-2xl animate-in slide-in-from-left duration-300 ease-out">
            {/* Header */}
            <div className="relative shrink-0 border-b border-[#EDE4D9] bg-gradient-to-b from-white to-[#FDF6EF] px-5 pb-4 pt-5">
              <div className="flex items-center justify-between">
                <Link href="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3">
                  <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#EDE4D9] bg-white shadow-sm">
                    <Image src="/images/safa/icon.png" alt="SAFA Naturals Logo" width={32} height={32} className="h-8 w-8 object-contain" />
                  </span>
                  <span className="flex flex-col leading-none">
                    <span className="font-serif text-lg font-extrabold text-[#1E120D]">
                      SAFA <span className="text-[#9A5F08]">Naturals</span>
                    </span>
                    <span className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#7A6458]">
                      Premium Edible Seeds
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#EDE4D9] bg-white text-[#1E120D] shadow-sm transition-all hover:text-[#9A5F08] active:scale-90"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>

              {/* Account card */}
              <div className="mt-4">
                {isLoggedIn && user ? (
                  <div className="rounded-2xl border border-[#EDE4D9] bg-white p-3.5 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E9A93A] to-[#3A2015] text-base font-bold text-white shadow-md shadow-[#9A5F08]/25">
                        {(user.name?.trim() ? user.name.trim().split(' ')[0] : 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#1E120D]">{user.name || 'Customer'}</p>
                        <p className="truncate text-xs text-[#7A6458]">{user.email}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EAF5ED] px-2 py-1 text-xs font-bold uppercase tracking-wide text-[#3A2015]">
                        <ShieldCheck className="h-3 w-3" />
                        {user.role === 'admin' ? 'Admin' : 'Member'}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Link
                        href="/account"
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-xl bg-[#FDF6EF] py-2 text-center text-xs font-semibold text-[#1E120D] transition-colors hover:bg-[#FDF0E6] hover:text-[#9A5F08]"
                      >
                        My Profile
                      </Link>
                      {user.role === 'admin' ? (
                        <Link
                          href="/admin"
                          onClick={() => setMobileMenuOpen(false)}
                          className="rounded-xl bg-[#EAF5ED] py-2 text-center text-xs font-bold text-[#3A2015] transition-colors hover:bg-[#DCEFE1]"
                        >
                          Admin Panel
                        </Link>
                      ) : (
                        <Link
                          href="/account/orders"
                          onClick={() => setMobileMenuOpen(false)}
                          className="rounded-xl bg-[#FDF6EF] py-2 text-center text-xs font-semibold text-[#1E120D] transition-colors hover:bg-[#FDF0E6] hover:text-[#9A5F08]"
                        >
                          My Orders
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1E120D] to-[#4A2C1D] p-4 text-white shadow-md">
                    <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[#E9A93A]/20 blur-xl" />
                    <div className="relative flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
                        <User className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-tight">Welcome to SAFA Naturals</p>
                        <p className="text-base mt-0.5 leading-snug text-white/75">Sign in to track orders &amp; wishlist</p>
                      </div>
                    </div>
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="relative mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#9A5F08] py-2.5 text-sm font-bold text-white shadow-lg shadow-black/20 transition-all hover:bg-[#E9A93A] active:scale-[0.98]"
                    >
                      Sign In / Register
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Scrollable menu */}
            <nav className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              <p className="px-2 pb-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#6E5951]">Browse</p>
              <div className="space-y-1">
                <MobileNavItem
                  href="/"
                  label="Home"
                  Icon={Home}
                  tone="orange"
                  active={pathname === '/'}
                  onClick={(e) => {
                    setMobileMenuOpen(false)
                    handleHomeClick(e)
                  }}
                />

                {/* Categories accordion */}
                <div className={`overflow-hidden rounded-2xl transition-colors ${mobileCategoriesOpen ? 'bg-white shadow-sm ring-1 ring-[#EDE4D9]' : ''}`}>
                  <button
                    type="button"
                    onClick={() => setMobileCategoriesOpen(!mobileCategoriesOpen)}
                    aria-expanded={mobileCategoriesOpen}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-white"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF5ED] text-[#3A2015]">
                      <LayoutGrid className="h-[18px] w-[18px]" />
                    </span>
                    <span className="flex-1 text-base font-semibold text-[#1E120D]">Categories</span>
                    <span className="text-sm font-semibold text-[#9A5F08]">{mobileCategoriesOpen ? 'Hide' : 'Show'}</span>
                  </button>

                  {mobileCategoriesOpen && (
                    <div className="space-y-1.5 px-2.5 pb-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
                      {resolvedShopCategories.map((cat) => (
                        <Link
                          key={cat.name}
                          href={cat.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="group flex items-center gap-3 rounded-xl bg-[#FDF6EF] p-2 transition-all hover:bg-[#FDF0E6] active:scale-[0.99]"
                        >
                          <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#EDE4D9] bg-white">
                            <Image src={cat.image} alt={cat.name} fill sizes="44px" className="object-cover" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold text-[#1E120D] group-hover:text-[#9A5F08]">{cat.name}</span>
                              {cat.badge && (
                                <span className="shrink-0 rounded-full bg-[#FFF3E6] px-1.5 py-0.5 text-xs font-bold uppercase text-[#9A5F08]">
                                  {cat.badge}
                                </span>
                              )}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-[#7A6458]">{cat.subtext}</span>
                          </span>
                        </Link>
                      ))}
                      <Link
                        href="/shop"
                        onClick={() => setMobileMenuOpen(false)}
                        className="mt-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#1E120D] py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#4A2C1D]"
                      >
                        Browse All Categories
                      </Link>
                    </div>
                  )}
                </div>

                <MobileNavItem
                  href="/shop"
                  label="Shop All Seeds"
                  Icon={Store}
                  tone="orange"
                  active={pathname === '/shop'}
                  onClick={() => setMobileMenuOpen(false)}
                  right={<span className="rounded-full bg-[#9A5F08] px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">Pure</span>}
                />
                <MobileNavItem
                  href="/about"
                  label="About Us"
                  Icon={Leaf}
                  tone="green"
                  active={pathname === '/about'}
                  onClick={() => setMobileMenuOpen(false)}
                />
                <MobileNavItem
                  href="/benefits"
                  label="Benefits"
                  Icon={Heart}
                  tone="orange"
                  active={pathname?.startsWith('/benefits') ?? false}
                  onClick={() => setMobileMenuOpen(false)}
                />
                <MobileNavItem
                  href="/recipes"
                  label="Recipes"
                  Icon={ChefHat}
                  tone="green"
                  active={pathname?.startsWith('/recipes') ?? false}
                  onClick={() => setMobileMenuOpen(false)}
                />
                <MobileNavItem
                  href="/blog"
                  label="Blog"
                  Icon={BookOpen}
                  tone="orange"
                  active={pathname?.startsWith('/blog') ?? false}
                  onClick={() => setMobileMenuOpen(false)}
                />
                <MobileNavItem
                  href="/contact"
                  label="Contact"
                  Icon={Phone}
                  tone="orange"
                  active={pathname === '/contact'}
                  onClick={() => setMobileMenuOpen(false)}
                />
              </div>

              <p className="px-2 pb-1.5 pt-5 text-xs font-bold uppercase tracking-[0.18em] text-[#6E5951]">My Account</p>
              <div className="space-y-1">
                <MobileNavItem
                  href="/wishlist"
                  label="Saved Wishlist"
                  Icon={Heart}
                  tone="rose"
                  active={pathname === '/wishlist'}
                  onClick={() => setMobileMenuOpen(false)}
                  right={
                    wishlistCount > 0 ? (
                      <span className="min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-center text-xs font-bold text-white">{wishlistCount}</span>
                    ) : (
                      <span className="text-xs text-[#6E5951]">Empty</span>
                    )
                  }
                />
                <MobileNavItem
                  href="/account/orders"
                  label="My Orders"
                  Icon={Package}
                  tone="green"
                  active={pathname === '/account/orders'}
                  onClick={() => setMobileMenuOpen(false)}
                />
                {isLoggedIn && (
                  <MobileNavItem
                    href="/account/addresses"
                    label="Saved Addresses"
                    Icon={MapPin}
                    tone="green"
                    active={pathname === '/account/addresses'}
                    onClick={() => setMobileMenuOpen(false)}
                  />
                )}
                {isLoggedIn && (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false)
                      handleLogout()
                    }}
                    disabled={isLoggingOut}
                    type="button"
                    className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-rose-50 disabled:opacity-60"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                      {isLoggingOut ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <LogOut className="h-[18px] w-[18px]" />}
                    </span>
                    <span className="flex-1 text-base font-semibold text-rose-700">{isLoggingOut ? 'Signing out...' : 'Sign Out'}</span>
                  </button>
                )}
              </div>
            </nav>

            {/* Fixed bottom actions */}
            <div className="shrink-0 space-y-2.5 border-t border-[#EDE4D9] bg-white/70 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 backdrop-blur">
              <Link
                href="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#3A2015] to-[#1E120D] py-3.5 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-[#9A5F08]/30 transition-all active:scale-[0.98]"
              >
                <Sparkles className="h-4 w-4" />
                Shop Seeds
              </Link>
              <div className="flex items-center justify-center gap-2 rounded-xl bg-[#EAF5ED] px-3 py-2 text-xs font-semibold text-[#3A2015]">
                <Truck className="h-4 w-4 shrink-0" />
                <span>{shipping.acrossIndia}</span>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

function CountBadge({ count }: { count: number }) {
  return (
    <CountPop count={count} className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E9A93A] px-1 text-xs font-bold text-[#1E120D]" />
  )
}

const NAV_TONES = {
  orange: 'bg-[#FFF3E6] text-[#9A5F08]',
  green: 'bg-[#EAF5ED] text-[#3A2015]',
  rose: 'bg-rose-50 text-rose-500',
} as const

/** One row of the mobile menu: icon tile, label, and optional badge. */
function MobileNavItem({
  href,
  label,
  Icon,
  tone,
  active,
  right,
  onClick,
}: {
  href: string
  label: string
  Icon: LucideIcon
  tone: keyof typeof NAV_TONES
  active: boolean
  right?: React.ReactNode
  onClick: (event: React.MouseEvent<HTMLAnchorElement>) => void
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`group relative flex items-center gap-3 rounded-2xl px-3 py-3 transition-all active:scale-[0.99] ${
        active ? 'bg-white shadow-sm ring-1 ring-[#EDE4D9]' : 'hover:bg-white'
      }`}
    >
      {active && <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#9A5F08]" />}
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${NAV_TONES[tone]}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className={`flex-1 text-base font-semibold ${active ? 'text-[#9A5F08]' : 'text-[#1E120D]'}`}>{label}</span>
      {right}
    </Link>
  )
}
