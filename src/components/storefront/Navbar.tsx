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
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from '@/lib/fallbackCatalog'
import { useSite, useT } from '@/contexts/SiteContext'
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
    image: p.featured_image_url || '/images/safa/leaf-icon.png',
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

export function Navbar({
  isLoggedIn = false,
  user = null,
  categories = [],
}: {
  isLoggedIn?: boolean
  user?: { name: string; email: string; role?: string } | null
  categories?: ShopCategoryInput[]
}) {
  const tx = useT()
  const resolvedShopCategories = resolveShopCategories(categories.length > 0 ? categories : FALLBACK_CATEGORIES)

  const { itemCount } = useCart()
  const { brand, header } = useSite()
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
      <header className="sticky top-0 z-40 w-full border-b border-line bg-surface text-forest shadow-[0_4px_20px_rgba(11,61,11,0.08)]">
        <nav aria-label="Main" className="container-main grid h-[var(--header-height)] grid-cols-[1fr_auto_1fr] items-center lg:grid-cols-[auto_1fr_auto]">
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full text-forest transition-colors hover:text-gold-text cursor-pointer lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
          >
            <Menu className="h-7 w-7" />
          </button>

          <Link href="/" onClick={handleHomeClick} aria-label={`${brand.siteName} home`} className="-translate-x-3 lg:-translate-x-[var(--logo-shift)]">
            <Image src={brand.logoImage} alt={brand.siteName} width={960} height={234} sizes="(max-width: 1024px) 230px, 20vw" priority className="h-auto w-[min(calc(100vw-11.5rem),230px)] lg:w-[clamp(165px,17.5vw,380px)]" />
          </Link>

          <ul className="hidden items-center justify-center gap-1 lg:flex xl:gap-2">
            {header.menu.map((link) => {
              const active = link.href === '/' ? pathname === '/' : pathname?.startsWith(link.href)
              const className = `inline-flex min-h-11 items-center rounded-full px-3 text-[clamp(0.95rem,0.9rem+0.2vw,1.125rem)] font-semibold transition-colors xl:px-[clamp(1rem,1.3vw,1.75rem)] ${
                active ? 'bg-gold text-forest' : 'text-forest hover:text-gold-text'
              }`
              if (link.href !== '/shop') {
                return (
                  <li key={`${link.href}-${link.label}`}>
                    <Link href={link.href} onClick={link.href === '/' ? handleHomeClick : undefined} aria-current={active ? 'page' : undefined} className={className}>
                      {link.label}
                    </Link>
                  </li>
                )
              }
              return (
                <li key={`${link.href}-${link.label}`} className="relative" onMouseEnter={() => setCategoriesDropdownOpen(true)} onMouseLeave={() => setCategoriesDropdownOpen(false)}
                  onFocus={() => setCategoriesDropdownOpen(true)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) setCategoriesDropdownOpen(false)
                  }}
                >
                  <div ref={dropdownRef}>
                    <Link href="/shop" aria-current={active ? 'page' : undefined} className={className}>
                      {tx('Shop')}
                    </Link>
                    {categoriesDropdownOpen && (
                      <div className="absolute left-0 top-full z-50 pt-2">
                        <ul className="w-72 rounded-2xl bg-surface p-2 text-forest shadow-2xl">
                          {resolvedShopCategories.map((cat) => (
                            <li key={cat.slug}>
                              <Link
                                href={cat.href}
                                onClick={() => setCategoriesDropdownOpen(false)}
                                className="flex items-center gap-3 rounded-xl p-2 font-semibold transition-colors hover:bg-gold-soft"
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
                              className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-forest p-3 text-sm font-bold text-white hover:bg-forest-soft"
                            >
                              {tx('View all products')}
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
              className="flex h-11 w-11 items-center justify-center rounded-full text-forest transition-colors hover:text-gold-text cursor-pointer"
              aria-label="Search"
            >
              <Search className="h-6 w-6" />
            </button>
            <Link href="/wishlist" aria-label={`Wishlist, ${wishlistCount} items`} className="flex h-11 w-11 items-center justify-center rounded-full text-forest transition-colors hover:text-gold-text relative !hidden lg:!flex">
              <Heart className="h-6 w-6" />
              {wishlistCount > 0 && <CountBadge count={wishlistCount} />}
            </Link>
            <Link href={isLoggedIn ? '/account' : '/login'} aria-label={isLoggedIn ? 'My account' : 'Sign in'} className="flex h-11 w-11 items-center justify-center rounded-full text-forest transition-colors hover:text-gold-text !hidden lg:!flex">
              <User className="h-6 w-6" />
            </Link>
            <Link href="/cart" aria-label={`Cart, ${itemCount} items`} className="flex h-11 w-11 items-center justify-center rounded-full text-forest transition-colors hover:text-gold-text relative">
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

          <div className="fixed top-0 inset-x-0 bg-page text-forest p-4 shadow-2xl z-[100000] border-b border-line">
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
                  className="absolute left-2.5 p-1 text-gold-text hover:text-forest-soft cursor-pointer"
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
                  placeholder={tx('Search pumpkin, chia, sunflower...')}
                  className="w-full pl-9 pr-9 py-2.5 rounded-[5px] bg-white border border-line text-base text-forest placeholder-muted focus:outline-none focus:ring-2 focus:ring-leaf/25"
                />
                {isSearching ? (
                  <Loader2 className="w-4 h-4 text-gold-text animate-spin absolute right-3 pointer-events-none" />
                ) : desktopSearchQuery && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    className="absolute right-3 text-muted hover:text-forest cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </form>

              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                className="p-2 text-forest hover:text-gold-text text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                {tx('Cancel')}
              </button>
            </div>

            {/* Live Search Suggestions Dropdown */}
            {desktopSearchQuery.trim().length >= 1 && (
              <div className="mt-3 bg-white rounded-[5px] text-forest overflow-hidden shadow-xl border border-line max-h-72 overflow-y-auto">
                {searchResults.length === 0 && !isSearching ? (
                  <div className="p-4 text-center text-xs text-muted">
                    {tx('No products found for “')}<strong>{desktopSearchQuery}</strong>&rdquo;
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {searchResults.map((item) => (
                      <Link
                        key={item.id}
                        href={`/product/${item.slug}`}
                        onClick={() => {
                          setMobileSearchOpen(false)
                          setDesktopSearchQuery('')
                        }}
                        className="flex items-center gap-3 p-2.5 hover:bg-page transition-colors"
                      >
                        <div className="w-10 h-10 relative rounded-[5px] overflow-hidden bg-page shrink-0 border border-line">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-forest truncate">
                            {item.name}
                          </h4>
                          {item.price && (
                            <p className="text-xs font-bold text-forest-soft">
                              {tx('From ₹')}{item.price}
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
          <div className="fixed inset-y-0 left-0 z-[100000] flex w-[88%] max-w-[360px] flex-col overflow-hidden rounded-r-3xl bg-page text-forest shadow-2xl animate-in slide-in-from-left duration-300 ease-out">
            {/* Header */}
            <div className="relative shrink-0 border-b border-line bg-gradient-to-b from-white to-page px-5 pb-4 pt-5">
              <div className="flex items-center justify-between">
                <Link href="/" onClick={() => setMobileMenuOpen(false)} className="flex flex-col">
                  <Image src={brand.logoImage} alt={brand.siteName} width={960} height={234} sizes="190px" className="h-auto w-[190px]" />
                  <span className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                    {tx('Premium Edible Seeds')}
                  </span>
                </Link>
                <button
                  type="button"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-forest shadow-sm transition-all hover:text-gold-text active:scale-90"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>

              {/* Account card */}
              <div className="mt-4">
                {isLoggedIn && user ? (
                  <div className="rounded-2xl border border-line bg-white p-3.5 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold to-forest-soft text-base font-bold text-white shadow-md shadow-leaf/25">
                        {(user.name?.trim() ? user.name.trim().split(' ')[0] : 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-forest">{user.name || tx('Customer')}</p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-leaf-soft px-2 py-1 text-xs font-bold uppercase tracking-wide text-forest-soft">
                        <ShieldCheck className="h-3 w-3" />
                        {user.role === 'admin' ? tx('Admin') : tx('Member')}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Link
                        href="/account"
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-xl bg-page py-2 text-center text-xs font-semibold text-forest transition-colors hover:bg-gold-soft hover:text-gold-text"
                      >
                        {tx('My Profile')}
                      </Link>
                      {user.role === 'admin' ? (
                        <Link
                          href="/admin"
                          onClick={() => setMobileMenuOpen(false)}
                          className="rounded-xl bg-leaf-soft py-2 text-center text-xs font-bold text-forest-soft transition-colors hover:bg-leaf-soft"
                        >
                          {tx('Admin Panel')}
                        </Link>
                      ) : (
                        <Link
                          href="/account/orders"
                          onClick={() => setMobileMenuOpen(false)}
                          className="rounded-xl bg-page py-2 text-center text-xs font-semibold text-forest transition-colors hover:bg-gold-soft hover:text-gold-text"
                        >
                          {tx('My Orders')}
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-forest to-forest-soft p-4 text-white shadow-md">
                    <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gold/20 blur-xl" />
                    <div className="relative flex items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
                        <Image src={brand.iconImage} alt="" width={64} height={64} className="h-8 w-8 object-contain" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-tight">{tx('Welcome to')} {brand.siteName}</p>
                        <p className="text-base mt-0.5 leading-snug text-white/75">{tx('Sign in to track orders & wishlist')}</p>
                      </div>
                    </div>
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="relative mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-leaf py-2.5 text-sm font-bold text-white shadow-lg shadow-black/20 transition-all hover:bg-gold active:scale-[0.98]"
                    >
                      {tx('Sign In / Register')}
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Scrollable menu */}
            <nav className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              <p className="px-2 pb-1.5 text-xs font-bold uppercase tracking-[0.18em] text-muted">{tx('Browse')}</p>
              <div className="space-y-1">
                <MobileNavItem
                  href="/"
                  label={tx('Home')}
                  Icon={Home}
                  tone="orange"
                  active={pathname === '/'}
                  onClick={(e) => {
                    setMobileMenuOpen(false)
                    handleHomeClick(e)
                  }}
                />

                {/* Categories accordion */}
                <div className={`overflow-hidden rounded-2xl transition-colors ${mobileCategoriesOpen ? 'bg-white shadow-sm ring-1 ring-line' : ''}`}>
                  <button
                    type="button"
                    onClick={() => setMobileCategoriesOpen(!mobileCategoriesOpen)}
                    aria-expanded={mobileCategoriesOpen}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-white"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-leaf-soft text-forest-soft">
                      <LayoutGrid className="h-[18px] w-[18px]" />
                    </span>
                    <span className="flex-1 text-base font-semibold text-forest">{tx('Categories')}</span>
                    <span className="text-sm font-semibold text-gold-text">{mobileCategoriesOpen ? tx('Hide') : tx('Show')}</span>
                  </button>

                  {mobileCategoriesOpen && (
                    <div className="space-y-1.5 px-2.5 pb-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
                      {resolvedShopCategories.map((cat) => (
                        <Link
                          key={cat.name}
                          href={cat.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="group flex items-center gap-3 rounded-xl bg-page p-2 transition-all hover:bg-gold-soft active:scale-[0.99]"
                        >
                          <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-line bg-white">
                            <Image src={cat.image} alt={cat.name} fill sizes="44px" className="object-cover" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold text-forest group-hover:text-gold-text">{cat.name}</span>
                              {cat.badge && (
                                <span className="shrink-0 rounded-full bg-gold-soft px-1.5 py-0.5 text-xs font-bold uppercase text-gold-text">
                                  {cat.badge}
                                </span>
                              )}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-muted">{cat.subtext}</span>
                          </span>
                        </Link>
                      ))}
                      <Link
                        href="/shop"
                        onClick={() => setMobileMenuOpen(false)}
                        className="mt-1 flex items-center justify-center gap-1.5 rounded-xl bg-forest py-2.5 text-xs font-bold text-white transition-colors hover:bg-forest-soft"
                      >
                        {tx('Browse All Categories')}
                      </Link>
                    </div>
                  )}
                </div>

                <MobileNavItem
                  href="/shop"
                  label={tx('Shop All Seeds')}
                  Icon={Store}
                  tone="orange"
                  active={pathname === '/shop'}
                  onClick={() => setMobileMenuOpen(false)}
                  right={<span className="rounded-full bg-leaf px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">{tx('Pure')}</span>}
                />
                <MobileNavItem
                  href="/about"
                  label={tx('About Us')}
                  Icon={Leaf}
                  tone="green"
                  active={pathname === '/about'}
                  onClick={() => setMobileMenuOpen(false)}
                />
                <MobileNavItem
                  href="/benefits"
                  label={tx('Benefits')}
                  Icon={Heart}
                  tone="orange"
                  active={pathname?.startsWith('/benefits') ?? false}
                  onClick={() => setMobileMenuOpen(false)}
                />
                <MobileNavItem
                  href="/recipes"
                  label={tx('Recipes')}
                  Icon={ChefHat}
                  tone="green"
                  active={pathname?.startsWith('/recipes') ?? false}
                  onClick={() => setMobileMenuOpen(false)}
                />
                <MobileNavItem
                  href="/blog"
                  label={tx('Blog')}
                  Icon={BookOpen}
                  tone="orange"
                  active={pathname?.startsWith('/blog') ?? false}
                  onClick={() => setMobileMenuOpen(false)}
                />
                <MobileNavItem
                  href="/contact"
                  label={tx('Contact')}
                  Icon={Phone}
                  tone="orange"
                  active={pathname === '/contact'}
                  onClick={() => setMobileMenuOpen(false)}
                />
              </div>

              <p className="px-2 pb-1.5 pt-5 text-xs font-bold uppercase tracking-[0.18em] text-muted">{tx('My Account')}</p>
              <div className="space-y-1">
                <MobileNavItem
                  href="/wishlist"
                  label={tx('Saved Wishlist')}
                  Icon={Heart}
                  tone="rose"
                  active={pathname === '/wishlist'}
                  onClick={() => setMobileMenuOpen(false)}
                  right={
                    wishlistCount > 0 ? (
                      <span className="min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-center text-xs font-bold text-white">{wishlistCount}</span>
                    ) : (
                      <span className="text-xs text-muted">{tx('Empty')}</span>
                    )
                  }
                />
                <MobileNavItem
                  href="/account/orders"
                  label={tx('My Orders')}
                  Icon={Package}
                  tone="green"
                  active={pathname === '/account/orders'}
                  onClick={() => setMobileMenuOpen(false)}
                />
                {isLoggedIn && (
                  <MobileNavItem
                    href="/account/addresses"
                    label={tx('Saved Addresses')}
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
                    <span className="flex-1 text-base font-semibold text-rose-700">{isLoggingOut ? tx('Signing out...') : tx('Sign Out')}</span>
                  </button>
                )}
              </div>
            </nav>

            {/* Fixed bottom actions */}
            <div className="shrink-0 space-y-2.5 border-t border-line bg-white/70 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 backdrop-blur">
              <Link
                href="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-forest-soft to-forest py-3.5 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-leaf/30 transition-all active:scale-[0.98]"
              >
                <Sparkles className="h-4 w-4" />
                {tx('Shop Seeds')}
              </Link>
              <div className="flex items-center justify-center gap-2 rounded-xl bg-leaf-soft px-3 py-2 text-xs font-semibold text-forest-soft">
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
    <CountPop count={count} className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs font-bold text-forest" />
  )
}

const NAV_TONES = {
  orange: 'bg-gold-soft text-gold-text',
  green: 'bg-leaf-soft text-forest-soft',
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
        active ? 'bg-white shadow-sm ring-1 ring-line' : 'hover:bg-white'
      }`}
    >
      {active && <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-leaf" />}
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${NAV_TONES[tone]}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className={`flex-1 text-base font-semibold ${active ? 'text-gold-text' : 'text-forest'}`}>{label}</span>
      {right}
    </Link>
  )
}
