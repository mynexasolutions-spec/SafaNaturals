import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbJsonLd } from '@/lib/seo'
import { CornerAccentImage } from '@/components/storefront/CornerAccents'
import { ProductCard } from '@/components/storefront/ProductCard'
import { MoreSeedsCard } from '@/components/storefront/MoreSeedsCard'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ShopSidebar } from './_components/ShopSidebar'
import { Sparkles, X, Leaf } from 'lucide-react'
import { inProductOrder } from '@/lib/productOrder'
import { toCardProduct } from '@/lib/productCard'
import { withDraftRows } from '@/lib/preview'
import { getSite, getT } from '@/lib/site'
import { resolveHomeIcon } from '@/lib/homeIcons'
import { FALLBACK_PRODUCTS, FALLBACK_CATEGORIES } from '@/lib/fallbackCatalog'

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}): Promise<Metadata> {
  const params = await searchParams
  const categorySlug = typeof params.category === 'string' ? params.category : null
  const searchText = typeof params.q === 'string' ? params.q.trim() : ''
  const pageNumber = parseInt(typeof params.page === 'string' ? params.page : '1', 10) || 1

  const { shopPage, brand } = await getSite()
  let categoryName: string | null = null
  if (categorySlug) {
    try {
      const supabase = await createClient()
      const { data } = await supabase.from('categories').select('name').eq('slug', categorySlug).eq('is_active', true).maybeSingle()
      categoryName = data?.name ?? null
    } catch {
      // use the built-in list below
    }
    categoryName = categoryName ?? FALLBACK_CATEGORIES.find((c) => c.slug === categorySlug)?.name ?? null
  }

  const base = categorySlug && categoryName ? `/shop?category=${categorySlug}` : '/shop'
  const canonical = pageNumber > 1 ? `${base}${base.includes('?') ? '&' : '?'}page=${pageNumber}` : base

  const title = categoryName
    ? `${categoryName} — Buy Online`
    : shopPage.seoTitle
  const description = categoryName
    ? `Shop ${categoryName} from ${brand.siteName}. No preservatives, hygienically packed and delivered across India.`
    : shopPage.seoDescription

  return {
    title: pageNumber > 1 ? `${title} (Page ${pageNumber})` : title,
    description,
    alternates: { canonical },
    // Search result pages are thin and endless, so Google follows their links but does not list them
    robots: searchText ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: brand.siteName }],
    },
  }
}

export const dynamic = 'force-dynamic'

// Helper function for modern smart pagination range with dots
function getPaginationRange(current: number, total: number): (number | string)[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const delta = 1
  const range: number[] = []
  const rangeWithDots: (number | string)[] = []
  let prevNumber: number | undefined

  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
      range.push(i)
    }
  }

  for (const i of range) {
    if (prevNumber !== undefined) {
      if (i - prevNumber === 2) {
        rangeWithDots.push(prevNumber + 1)
      } else if (i - prevNumber !== 1) {
        rangeWithDots.push('...')
      }
    }
    rangeWithDots.push(i)
    prevNumber = i
  }

  return rangeWithDots
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const tx = await getT()
  const params = await searchParams
  const categoryFilter = typeof params.category === 'string' ? params.category : null
  const searchQuery = typeof params.q === 'string' ? params.q : null
  // These characters have a meaning in the filter syntax
  const searchTerm = searchQuery?.replace(/[,()%*\\"]/g, ' ').trim()
  const pageStr = typeof params.page === 'string' ? params.page : '1'
  const page = parseInt(pageStr, 10) || 1
  const limit = 9 // Exactly 12 products per page
  const from = (page - 1) * limit
  const to = from + limit - 1

  const supabase = await createClient()
  const { shopPage } = await getSite()

  const fetchWithTimeout = async <T,>(promise: PromiseLike<T>, timeoutMs = 5000): Promise<T | null> => {
    try {
      const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs))
      return (await Promise.race([Promise.resolve(promise), timeout])) as T | null
    } catch {
      return null
    }
  }

  // Fetch all active categories for the sidebar
  const categoriesRes = await fetchWithTimeout(
    supabase.from('categories').select('*').eq('is_active', true).order('display_order').order('name')
  )
  const dbCategories = await withDraftRows<any>('categories', (categoriesRes as any)?.data || [])
  const categories = dbCategories && dbCategories.length > 0 ? dbCategories : FALLBACK_CATEGORIES

  // Resolve category id if filtered
  const selectedCategory = categoryFilter && categories
    ? categories.find((c: any) => c.slug === categoryFilter)
    : null

  // An old link to a category that was removed or hidden
  if (categoryFilter && !selectedCategory && dbCategories.length > 0) notFound()

  // Build the products query
  const buildQuery = () => {
    let query = supabase
      .from('products')
      .select(`
        *,
        categories (
          id,
          name,
          slug
        ),
        product_variants (
          id,
          variant_name,
          price,
          original_price,
          stock_quantity,
          is_active
        ),
        product_information (label, value)
      `, { count: 'exact' })
      .eq('is_active', true)

    if (selectedCategory && dbCategories && dbCategories.length > 0) {
      query = query.eq('category_id', selectedCategory.id)
    }

    if (searchTerm) {
      query = query.or(`name.ilike.%${searchTerm}%,short_description.ilike.%${searchTerm}%,slug.ilike.%${searchTerm}%`)
    }

    return query
  }

  // Each run starts from its own copy of the query, because .order() adds to the query it is called on
  const productsRes = await fetchWithTimeout(
    inProductOrder((column) => buildQuery().order(column).order('name').range(from, to))
  )
  const products = (await withDraftRows<any>('products', (productsRes as any)?.data || [])).filter((product) => product.is_active !== false)
  const count = (productsRes as any)?.count || (products ? products.length : 0)

  let cardProducts = ((products || []) as any[]).map(toCardProduct)

  // Fallback to static catalog if DB is empty or not yet seeded
  let totalCount = count
  if (!products || products.length === 0) {
    let fallbackList = Object.values(FALLBACK_PRODUCTS)
    if (categoryFilter) {
      fallbackList = fallbackList.filter((p) => p.categories.slug === categoryFilter)
    }
    if (searchQuery) {
      const qLower = searchQuery.toLowerCase()
      fallbackList = fallbackList.filter(
        (p) =>
          p.name.toLowerCase().includes(qLower) ||
          p.short_description.toLowerCase().includes(qLower) ||
          p.slug.toLowerCase().includes(qLower)
      )
    }
    totalCount = fallbackList.length
    const pagedFallback = fallbackList.slice(from, to + 1)

    cardProducts = pagedFallback.map(toCardProduct)
  }

  const totalPages = Math.ceil(totalCount / limit) || 1
  const paginationRange = getPaginationRange(page, totalPages)

  const currentCategoryName = categoryFilter
    ? categories?.find((c: any) => c.slug === categoryFilter)?.name
    : null

  // Helper to build page URL preserving active category and search query
  const buildPageUrl = (targetPage: number) => {
    const queryParts: string[] = [`page=${targetPage}`]
    if (categoryFilter) queryParts.push(`category=${encodeURIComponent(categoryFilter)}`)
    if (searchQuery) queryParts.push(`q=${encodeURIComponent(searchQuery)}`)
    return `/shop?${queryParts.join('&')}`
  }

  return (
    <div className="bg-page min-h-screen text-forest pb-16 relative overflow-hidden">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/shop' },
          ...(categoryFilter && selectedCategory ? [{ name: selectedCategory.name, path: `/shop?category=${categoryFilter}` }] : []),
        ])}
      />
      {/* ── Ambient Background Lighting Gradients (matching Home Page) ── */}
      <div
        className="absolute inset-0 pointer-events-none select-none z-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 5%, rgba(243,188,36, 0.07) 0%, transparent 45%),
            radial-gradient(circle at 92% 12%, rgba(243,188,36, 0.06) 0%, transparent 35%),
            radial-gradient(circle at 5% 40%, rgba(11,61,11, 0.05) 0%, transparent 40%),
            radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.6) 0%, transparent 70%)
          `,
        }}
      />

      {/* Decorative Corner Asset: Top Right Leaves */}
      <div className="absolute top-0 right-0 w-28 h-24 sm:w-32 sm:h-32 lg:w-40 lg:h-40 xl:w-72 xl:h-72 pointer-events-none select-none mix-blend-multiply z-0 opacity-100">
        <CornerAccentImage
          kind="leaves"
          alt=""
          fill
          className="object-contain object-top-right"
          sizes="(max-width: 640px) 112px, 320px"
          priority={false}
        />
      </div>

      <div className="container-main relative z-10 pt-[100px] sm:pt-10">

        {/* ── Modern Hero Header Banner (Home Page Typography & Style) ── */}
        <div className="text-center space-y-3 max-w-3xl mx-auto mb-8 sm:mb-10">
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-leaf-soft border border-leaf-line text-forest-soft text-xs font-semibold tracking-wider uppercase shadow-2xs">
            <Leaf className="w-3.5 h-3.5 text-forest-soft fill-forest-soft/20" />
            <span>{shopPage.badge}</span>
          </div>

          {/* Main Serif Headline */}
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-forest leading-[1.2]">
            {currentCategoryName ? (
              <>
                {tx('Shop')} <span className="text-gold-shine">{currentCategoryName}</span>
              </>
            ) : (
              <>
                {shopPage.titleFirst} <span className="text-gold-shine">{shopPage.titleHighlight}</span>
              </>
            )}
          </h1>

          {/* Subheading */}
          <p className="text-base hidden sm:block text-muted max-w-2xl mx-auto leading-relaxed font-medium">
            {shopPage.paragraph}
          </p>

          {/* 4 Mini Trust Indicators */}
          <div className="hidden sm:flex flex-wrap items-center justify-center gap-3 sm:gap-6 pt-2 text-xs text-body font-semibold">
            {shopPage.trustBadges.map((badge, i) => {
              const Icon = resolveHomeIcon(badge.icon, Leaf)
              return (
                <span key={i} className="inline-flex items-center gap-1.5">
                  <Icon className={`w-3.5 h-3.5 ${i % 2 ? 'text-gold-rich' : 'text-forest-soft'}`} />
                  <span>{badge.label}</span>
                </span>
              )
            })}
          </div>
        </div>

        {/* ── Active Filter & Results Summary Strip ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3 border-b border-line">
          <div className="text-xs sm:text-sm text-body">
            {tx('Showing')} <strong className="text-forest font-extrabold">{totalCount > 0 ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, totalCount)}</strong> {tx('of')} <strong className="text-forest font-extrabold">{totalCount}</strong> {totalCount === 1 ? tx('item') : tx('items')}
            {searchQuery && <span> {tx('for “')}<strong>{searchQuery}</strong>&rdquo;</span>}
          </div>

          {/* Active Filter Chips */}
          {(categoryFilter || searchQuery) && (
            <div className="flex items-center gap-2">
              {categoryFilter && (
                <Link
                  href={`/shop${searchQuery ? `?q=${searchQuery}` : ''}`}
                  className="inline-flex items-center gap-1.5 rounded-[5px] bg-white border border-leaf/50 px-2.5 py-1 text-xs font-semibold text-leaf hover:bg-tint transition-colors shadow-2xs"
                >
                  <span>{tx('Category:')} {currentCategoryName || categoryFilter}</span>
                  <X className="w-3.5 h-3.5 text-gold-rich" />
                </Link>
              )}
              {searchQuery && (
                <Link
                  href={`/shop${categoryFilter ? `?category=${categoryFilter}` : ''}`}
                  className="inline-flex items-center gap-1.5 rounded-[5px] bg-white border border-leaf/50 px-2.5 py-1 text-xs font-semibold text-leaf hover:bg-tint transition-colors shadow-2xs"
                >
                  <span>{tx('Search: “')}{searchQuery}&rdquo;</span>
                  <X className="w-3.5 h-3.5 text-gold-rich" />
                </Link>
              )}
              <Link
                href="/shop"
                className="text-xs font-bold text-muted hover:text-gold-text underline transition-colors ml-1"
              >
                {tx('Clear all')}
              </Link>
            </div>
          )}
        </div>

        {/* ── Main Shop Grid: Sidebar + Modern Products Grid ── */}
        <div className="flex flex-col xl:flex-row gap-6 xl:gap-8 items-start">

          {/* Modern Shop Sidebar */}
          <ShopSidebar
            categories={categories || []}
            categoryFilter={categoryFilter}
            searchQuery={searchQuery}
          />

          {/* Product Grid Area */}
          <div className="flex-1 w-full">
            {cardProducts.length === 0 ? (
              <div className="text-center py-16 px-6 bg-white rounded-[5px] border border-line shadow-xs space-y-4">
                <div className="w-14 h-14 rounded-[5px] bg-tint border border-gold/40 flex items-center justify-center text-gold-rich mx-auto shadow-2xs">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-xl font-bold text-forest">{tx('No products found')}</h3>
                <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto">
                  {tx('We couldn\'t find any products matching your selection. Try adjusting your search or category filter.')}
                </p>
                {(searchQuery || categoryFilter) && (
                  <Link
                    href="/shop"
                    className="inline-flex items-center justify-center rounded-[5px] bg-leaf hover:bg-forest px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors"
                  >
                    {tx('View All Products')}
                  </Link>
                )}
              </div>
            ) : (
              <>
                {/* 2 columns on phones, 3 on tablets, 4 from laptop up */}
                <div data-reveal="each" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 2xl:gap-6">
                  {cardProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                  {totalCount === 3 && !searchQuery && !categoryFilter && <MoreSeedsCard />}
                </div>

                {/* ── Modern & Responsive Pagination Controls ── */}
                {totalPages > 1 && (
                  <div className="mt-10 sm:mt-12 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4">
                    {/* Left: Range Summary */}
                    <p className="text-xs text-muted order-2 sm:order-1 font-medium">
                      {tx('Showing')} <span className="font-bold text-forest">{(page - 1) * limit + 1}</span>–<span className="font-bold text-forest">{Math.min(page * limit, totalCount)}</span> {tx('of')}{' '}
                      <span className="font-bold text-forest">{totalCount}</span> {tx('products')}
                    </p>

                    {/* Right: Modern Responsive Controls */}
                    <nav
                      aria-label="Shop catalog pagination"
                      className="order-1 sm:order-2 flex items-center gap-1.5 sm:gap-2 select-none"
                    >
                      {/* Previous Page Button */}
                      {page > 1 ? (
                        <Link
                          href={buildPageUrl(page - 1)}
                          className="inline-flex items-center gap-1 min-h-11 px-4 bg-white border border-line rounded-[5px] text-sm font-bold text-body hover:bg-tint hover:text-leaf hover:border-leaf/40 transition-all shadow-2xs active:scale-95 cursor-pointer"
                          aria-label="Go to previous page"
                        >
                          <span>{tx('Prev')}</span>
                        </Link>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 px-3 py-2 bg-page border border-line/60 rounded-[5px] text-xs font-semibold text-muted/50 cursor-not-allowed pointer-events-none"
                          aria-disabled="true"
                        >
                          <span>{tx('Prev')}</span>
                        </span>
                      )}

                      {/* Mobile-only page indicator pill */}
                      <span className="sm:hidden px-3 py-2 bg-white border border-line rounded-[5px] text-xs font-bold text-forest shadow-2xs">
                        {tx('Page')} {page} {tx('of')} {totalPages}
                      </span>

                      {/* Desktop & Tablet Page Number Buttons */}
                      <div className="hidden sm:flex items-center gap-1.5">
                        {paginationRange.map((item, idx) => {
                          if (item === '...') {
                            return (
                              <span
                                key={`dots-${idx}`}
                                className="w-9 h-9 flex items-center justify-center text-xs font-bold text-muted"
                              >
                                …
                              </span>
                            )
                          }

                          const pageNum = item as number
                          const isCurrent = pageNum === page

                          return (
                            <Link
                              key={`page-${pageNum}`}
                              href={buildPageUrl(pageNum)}
                              aria-current={isCurrent ? 'page' : undefined}
                              className={`w-9 h-9 flex items-center justify-center rounded-[5px] text-xs font-bold transition-all duration-200 active:scale-95 ${
                                isCurrent
                                  ? 'bg-leaf text-white shadow-xs font-extrabold border border-leaf'
                                  : 'bg-white border border-line text-body hover:bg-tint hover:text-leaf hover:border-leaf/40'
                              }`}
                            >
                              {pageNum}
                            </Link>
                          )
                        })}
                      </div>

                      {/* Next Page Button */}
                      {page < totalPages ? (
                        <Link
                          href={buildPageUrl(page + 1)}
                          className="inline-flex items-center gap-1 min-h-11 px-4 bg-white border border-line rounded-[5px] text-sm font-bold text-body hover:bg-tint hover:text-leaf hover:border-leaf/40 transition-all shadow-2xs active:scale-95 cursor-pointer"
                          aria-label="Go to next page"
                        >
                          <span>{tx('Next')}</span>
                        </Link>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 px-3 py-2 bg-page border border-line/60 rounded-[5px] text-xs font-semibold text-muted/50 cursor-not-allowed pointer-events-none"
                          aria-disabled="true"
                        >
                          <span>{tx('Next')}</span>
                        </span>
                      )}
                    </nav>
                  </div>
                )}
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}
