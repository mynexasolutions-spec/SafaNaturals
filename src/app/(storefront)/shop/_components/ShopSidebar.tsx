'use client'

import { useT } from '@/contexts/SiteContext'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ShieldCheck,
  Search,
  X,
  Check,
  SlidersHorizontal,
  LayoutGrid,
  Sprout,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

type Category = {
  id: string
  name: string
  slug: string
}

/** A friendly icon per category, guessed from its name (falls back to a sprout). */
function categoryIcon(name: string, slug: string): LucideIcon {
  const text = `${name} ${slug}`.toLowerCase()
  return Sprout
}

function CategoryRow({
  href,
  label,
  Icon,
  active,
  onClick,
}: {
  href: string
  label: string
  Icon: LucideIcon
  active: boolean
  onClick: () => void
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onClick}
        aria-current={active ? 'true' : undefined}
        className={`group flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-all active:scale-[0.99] ${
          active
            ? 'bg-gradient-to-r from-forest-soft to-forest text-white shadow-md shadow-leaf/25'
            : 'text-body hover:bg-tint hover:text-forest'
        }`}
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
            active ? 'bg-white/20 text-white' : 'bg-tint text-gold-rich group-hover:bg-white'
          }`}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <span className={`flex-1 text-sm leading-snug ${active ? 'font-bold' : 'font-semibold'}`}>{label}</span>
        {active && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25">
            <Check className="h-3 w-3 text-white" />
          </span>
        )}
      </Link>
    </li>
  )
}

export function ShopSidebar({
  categories,
  categoryFilter,
  searchQuery,
}: {
  categories: Category[]
  categoryFilter: string | null
  searchQuery: string | null
}) {
  const tx = useT()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isOpen, setIsOpen] = useState(false)
  const [localSearch, setLocalSearch] = useState(searchQuery || '')
  const filterRef = useRef<HTMLDivElement>(null)
  const activeName = categories.find((cat) => cat.slug === categoryFilter)?.name ?? 'All Products'

  // Mobile: the category list floats over the products; close it on an outside tap or Escape
  useEffect(() => {
    if (!isOpen) return
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) setIsOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown, { passive: true })
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams(searchParams?.toString() || '')
    if (localSearch.trim()) {
      params.set('q', localSearch.trim())
    } else {
      params.delete('q')
    }
    params.set('page', '1')
    router.push(`/shop?${params.toString()}`)
  }

  const handleClearSearch = () => {
    setLocalSearch('')
    const params = new URLSearchParams(searchParams?.toString() || '')
    params.delete('q')
    params.set('page', '1')
    router.push(`/shop?${params.toString()}`)
  }

  return (
    <div className="relative z-20 w-full xl:w-64 flex-shrink-0 xl:sticky xl:top-[calc(var(--header-height)+1rem)] space-y-5">
      
      {/* 1. Quick Search Box Widget */}
      <div className="bg-white rounded-[5px] border border-line p-3.5 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="relative">
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={tx('Search seeds...')}
            className="w-full bg-page border border-line rounded-[5px] pl-9 pr-8 py-2 text-xs sm:text-sm text-forest placeholder-muted focus:outline-none focus:border-leaf focus:bg-white transition-all"
          />
          <Search className="w-4 h-4 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          {localSearch && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-gold-rich"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </div>

      {/* 2. Categories Filter Widget */}
      <div ref={filterRef} className="relative rounded-2xl border border-line bg-white shadow-sm xl:overflow-hidden">
        {/* Mobile toggle: shows what is selected right now */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          type="button"
          aria-expanded={isOpen}
          className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-gradient-to-r from-forest to-forest-soft p-3.5 text-left text-white xl:hidden"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <SlidersHorizontal className="h-[18px] w-[18px] text-gold" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold uppercase tracking-wider">{tx('Filter by Category')}</span>
            <span className="mt-0.5 block truncate text-xs text-white/70">{tx('Showing:')} {activeName}</span>
          </span>
          <span className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold">{isOpen ? tx('Close') : tx('Open')}</span>
        </button>

        {/* Desktop header */}
        <div className="hidden items-center justify-between bg-gradient-to-r from-forest to-forest-soft px-4 py-3.5 text-white xl:flex">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <SlidersHorizontal className="h-4 w-4 text-gold" />
            </span>
            <h3 className="font-serif text-sm font-bold tracking-wide text-white">{tx('Categories')}</h3>
          </div>
          {categoryFilter && (
            <Link
              href={`/shop${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`}
              className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/25"
            >
              {tx('Reset')}
            </Link>
          )}
        </div>

        {/* Categories list: floats over the products on phones, sits in the sidebar on desktop */}
        <div
          className={`${
            isOpen ? 'block' : 'hidden'
          } absolute inset-x-0 top-full z-30 mt-2 max-h-[70vh] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white shadow-2xl shadow-forest/15 animate-in fade-in slide-in-from-top-2 duration-200 xl:static xl:mt-0 xl:block xl:max-h-none xl:overflow-visible xl:rounded-none xl:border-0 xl:shadow-none xl:animate-none`}
        >
          <ul className="space-y-1 p-2.5">
            <CategoryRow
              href={`/shop${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`}
              label={tx('All Products')}
              Icon={LayoutGrid}
              active={!categoryFilter}
              onClick={() => setIsOpen(false)}
            />

            {categories.map((cat) => (
              <CategoryRow
                key={cat.id}
                href={`/shop?category=${cat.slug}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`}
                label={cat.name}
                Icon={categoryIcon(cat.name, cat.slug)}
                active={categoryFilter === cat.slug}
                onClick={() => setIsOpen(false)}
              />
            ))}
          </ul>
        </div>
      </div>

      {/* 3. Trust & Purity Assurance Widget (Desktop) */}
      <div className="hidden xl:block bg-white rounded-[5px] border border-line p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-1.5 text-forest font-serif font-bold text-xs uppercase tracking-wider border-b border-line pb-2">
          <ShieldCheck className="w-4 h-4 text-gold-rich" />
          <span>{tx('Our Purity Guarantee')}</span>
        </div>

        <div className="space-y-2.5 text-xs text-body">
          <div className="flex items-start gap-2">
            <span className="text-gold-text font-bold">✓</span>
            <span>{tx('100% Pure Edible Seeds')}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-gold-text font-bold">✓</span>
            <span>{tx('Zero Preservatives or Artificial Food Colors')}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-gold-text font-bold">✓</span>
            <span>{tx('Hygienically Packed')}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-gold-text font-bold">✓</span>
            <span>{tx('Resealable Fresh Packaging')}</span>
          </div>
        </div>
      </div>

    </div>
  )
}
