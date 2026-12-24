import { createClient } from '@/lib/supabase/server'
import { CornerAccentImage } from '@/components/storefront/CornerAccents'
import { createAdminClient } from '@/lib/supabase/admin'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Leaf } from 'lucide-react'
import { ProductImageGallery } from '@/components/storefront/ProductImageGallery'
import { ProductVariantSelector } from '@/components/storefront/ProductVariantSelector'
import { ProductTabsSection } from '@/components/storefront/ProductTabsSection'
import { RelatedProductsCarousel } from '@/components/storefront/RelatedProductsCarousel'
import { CARD_COLUMNS, toCardProduct, type CardProduct } from '@/lib/productCard'
import { FALLBACK_PRODUCTS, getFallbackProductBySlug } from '@/constants/fallbackProducts'
import { getEffectiveUser } from '@/lib/userAuth'
import { JsonLd } from '@/components/seo/JsonLd'
import { absoluteUrl, breadcrumbJsonLd, clip, productJsonLd, stripBrand } from '@/lib/seo'

function sanitizeBrand(str?: string | null): string | null | undefined {
  if (!str || typeof str !== 'string') return str
  return str
    .replace(/jaandaar\s*masal[ae]?/gi, 'SAFA Naturals')
    .replace(/jaandaar/gi, 'SAFA Naturals')
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  let name: string | null = null
  let title: string | null = null
  let description: string | null = null
  let image: string | null = null
  let canonicalSlug = slug

  try {
    const supabase = await createClient()
    const { data: product } = await supabase
      .from('products')
      .select('seo_title, seo_description, name, short_description, featured_image_url')
      .eq('slug', slug)
      .single()

    if (product) {
      name = sanitizeBrand(product.name) || null
      title = stripBrand(sanitizeBrand(product.seo_title)) || name
      description = sanitizeBrand(product.seo_description) || sanitizeBrand(product.short_description) || null
      image = product.featured_image_url || null
    }
  } catch {
    // fall back to the built-in catalogue below
  }

  if (!name) {
    const fallback = getFallbackProductBySlug(slug)
    if (fallback) {
      name = fallback.name
      title = fallback.name
      description = fallback.short_description
      image = fallback.featured_image_url
      canonicalSlug = fallback.slug
    }
  }

  if (!name) {
    name = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    title = name
  }

  const finalTitle = `${title} — Buy Online`
  const finalDescription = clip(description || `Buy authentic, 100% pure ${name} from SAFA Naturals. Freshly packed and delivered across India.`)
  const canonical = `/product/${canonicalSlug}`

  return {
    title: finalTitle,
    description: finalDescription,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      title: `${title} | SAFA Naturals`,
      description: finalDescription,
      url: canonical,
      ...(image ? { images: [{ url: absoluteUrl(image), alt: name }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | SAFA Naturals`,
      description: finalDescription,
      ...(image ? { images: [absoluteUrl(image)] } : {}),
    },
  }
}

export const dynamic = 'force-dynamic'

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  let product: any = null
  let isAuthenticated = false
  let reviews: any[] = []
  let relatedProducts: CardProduct[] = []
  let globalFaqs: any[] = []

  // Check effective logged-in user
  const effectiveUser = await getEffectiveUser()
  isAuthenticated = !!effectiveUser

  try {
    const adminClient = createAdminClient()

    // Fetch product and all related data from database
    const { data: dbProduct } = await adminClient
      .from('products')
      .select(`
        *,
        categories (id, name, slug),
        product_images (*),
        product_variants (*),
        product_information (*),
        product_faqs (*)
      `)
      .eq('slug', slug)
      .eq('is_active', true)
      .single()

    if (dbProduct) {
      product = {
        ...dbProduct,
        name: sanitizeBrand(dbProduct.name),
        short_description: sanitizeBrand(dbProduct.short_description),
        description: sanitizeBrand(dbProduct.description),
        product_information: (dbProduct.product_information || []).map((info: any) => ({
          ...info,
          label: sanitizeBrand(info.label),
          value: sanitizeBrand(info.value),
        })),
        product_faqs: (dbProduct.product_faqs || []).map((faq: any) => ({
          ...faq,
          question: sanitizeBrand(faq.question),
          answer: sanitizeBrand(faq.answer),
        })),
      }
    }

    // If db product exists, fetch reviews & related products
    if (product) {
      const adminClient = createAdminClient()

      if (product.use_global_faqs) {
        const { data: faqsData } = await adminClient
          .from('global_faqs')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true })

        if (faqsData && faqsData.length > 0) {
          globalFaqs = faqsData.map((faq: any) => ({
            ...faq,
            question: sanitizeBrand(faq.question),
            answer: sanitizeBrand(faq.answer),
          }))
        }
      }

      const { data: reviewsData } = await adminClient
        .from('reviews')
        .select('*')
        .eq('product_id', product.id)
        .eq('is_approved', true)
        .order('created_at', { ascending: false })

      if (reviewsData && reviewsData.length > 0) {
        const userIds = [...new Set(reviewsData.map((r: any) => r.user_id).filter(Boolean))]
        const profilesMap: Record<string, string> = {}

        if (userIds.length > 0) {
          const { data: profiles } = await adminClient
            .from('profiles')
            .select('id, full_name')
            .in('id', userIds)

          if (profiles) {
            profiles.forEach((p: any) => {
              if (p.id && p.full_name) profilesMap[p.id] = p.full_name
            })
          }

          const { data: users } = await adminClient
            .from('users')
            .select('id, full_name')
            .in('id', userIds)

          if (users) {
            users.forEach((u: any) => {
              if (u.id && u.full_name && !profilesMap[u.id]) profilesMap[u.id] = u.full_name
            })
          }
        }

        reviews = reviewsData.map((r: any) => ({
          id: r.id,
          rating: Number(r.rating) || 5,
          review_text: sanitizeBrand(r.review_text),
          created_at: r.created_at,
          user: {
            full_name: profilesMap[r.user_id] || 'Verified Customer',
          },
        }))
      }

      const { data: relatedProductsData } = await adminClient
        .from('products')
        .select(CARD_COLUMNS)
        .neq('id', product.id)
        .eq('is_active', true)
        .limit(20)

      if (relatedProductsData && relatedProductsData.length > 0) {
        const shuffled = [...relatedProductsData].sort(() => 0.5 - Math.random())
        relatedProducts = shuffled.slice(0, 10).map((rp: any) => toCardProduct({ ...rp, name: sanitizeBrand(rp.name) || rp.name }))
      }
    }
  } catch (err) {
    // Without a database the built-in catalogue below is the expected source, not an error
    if (isSupabaseConfigured) console.error('Error fetching product from DB:', err instanceof Error ? err.message : err)
  }

  // Graceful fallback to rich static catalog if not in database
  if (!product) {
    const fallback = getFallbackProductBySlug(slug)
    if (fallback) {
      product = fallback
    }
  }

  if (!product) {
    notFound()
  }

  // Build fallback related products if none found from DB
  if (relatedProducts.length === 0) {
    relatedProducts = Object.values(FALLBACK_PRODUCTS)
      .filter((p) => p.slug !== slug)
      .slice(0, 10)
      .map(toCardProduct)
  }

  // Sort relations
  const sortedInfo = (product.product_information || []).sort(
    (a: any, b: any) => (a.display_order || 0) - (b.display_order || 0)
  )
  const sortedFaqs = (product.product_faqs || []).sort(
    (a: any, b: any) => (a.display_order || 0) - (b.display_order || 0)
  )
  // The product's own FAQs always come first; store-wide FAQs are only appended when the admin switched that on.
  const displayedFaqs = product.use_global_faqs ? [...sortedFaqs, ...globalFaqs] : sortedFaqs

  // Structured data so Google can show price, availability and star ratings in search results
  const ratingCount = reviews.length > 0 ? reviews.length : Number(product.review_count) || 0
  const ratingValue =
    reviews.length > 0
      ? reviews.reduce((sum: number, r: any) => sum + (Number(r.rating) || 0), 0) / reviews.length
      : Number(product.average_rating) || 0

  const structuredData: Record<string, unknown>[] = [
    productJsonLd({
      slug: product.slug || slug,
      name: product.name,
      description: product.short_description || product.description,
      images: [product.featured_image_url, ...((product.product_images || []) as any[]).map((img) => img.image_url)],
      category: product.categories?.name,
      variants: product.product_variants || [],
      ratingValue,
      ratingCount,
      reviews: reviews.map((r: any) => ({
        author: r.user?.full_name || 'Verified Customer',
        rating: Number(r.rating) || 5,
        text: r.review_text,
        date: r.created_at,
      })),
    }),
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Shop', path: '/shop' },
      ...(product.categories?.slug ? [{ name: product.categories.name, path: `/shop?category=${product.categories.slug}` }] : []),
      { name: product.name, path: `/product/${product.slug || slug}` },
    ]),
  ]
  if (displayedFaqs.length > 0) {
    structuredData.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: displayedFaqs.slice(0, 10).map((faq: any) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    })
  }

  return (
    <div className="bg-[#FDF6EF] min-h-screen py-6 sm:py-10 text-[#1E120D] relative overflow-hidden">
      <JsonLd data={structuredData} />
      {/* ── Ambient Background Lighting Gradients ── */}
      <div
        className="absolute inset-0 pointer-events-none select-none z-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 5%, rgba(240, 152, 25, 0.08) 0%, transparent 45%),
            radial-gradient(circle at 92% 15%, rgba(224, 123, 12, 0.06) 0%, transparent 40%),
            radial-gradient(circle at 8% 85%, rgba(30,18,13, 0.05) 0%, transparent 40%),
            radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.6) 0%, transparent 70%)
          `,
        }}
      />

      {/* Decorative Corner Asset: Top Left Herbal Accent */}
      <div className="absolute top-0 left-0 w-36 h-36 sm:w-56 sm:h-56 lg:w-72 lg:h-72 pointer-events-none select-none mix-blend-multiply z-0 -scale-x-100 opacity-100">
        <CornerAccentImage
          kind="leaves"
          alt=""
          fill
          className="object-contain object-top-right"
          sizes="(max-width: 768px) 144px, 288px"
          priority={false}
        />
      </div>
      <div className="container-main relative z-10">

        {/* Product Hero Grid (Direct Content) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-x-[clamp(2rem,4vw,5rem)] items-start">

          {/* Left Column: Image Gallery (5 cols) */}
          <div className="">
            <ProductImageGallery
              images={product.product_images || []}
              productName={product.name}
              featuredImage={product.featured_image_url}
            />
          </div>

          {/* Right Column: Product Info & Actions (7 cols) */}
          <div className="flex min-w-0 flex-col justify-between lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
            <div>
              {/* Category Badge & Rating */}
              <div className="flex flex-wrap items-center gap-2 mb-2 sm:mb-3">
                {product.categories && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/90 border border-[#E8DFD5] text-xs font-bold uppercase tracking-wider text-[#9A5F08]">
                    {product.categories.name}
                  </span>
                )}
                {product.review_count > 0 && product.average_rating > 0 ? (
                  <a
                    href="#reviews"
                    className="flex items-center gap-1 text-xs text-amber-700 font-bold bg-white/90 hover:bg-white px-3 min-h-11 lg:min-h-0 lg:px-2.5 lg:py-0.5 rounded-full border border-amber-200/60 transition-colors cursor-pointer shadow-xs"
                  >
                    <span>★</span>
                    <span>{Number(product.average_rating).toFixed(1)}</span>
                    <span className="text-stone-600 font-normal">
                      ({product.review_count} {product.review_count === 1 ? 'review' : 'reviews'})
                    </span>
                  </a>
                ) : (
                  <a
                    href="#reviews"
                    className="flex items-center gap-1.5 text-xs text-stone-600 font-medium bg-white/90 hover:bg-white px-3 min-h-11 lg:min-h-0 lg:px-2.5 lg:py-0.5 rounded-full border border-stone-200 transition-colors cursor-pointer shadow-xs"
                  >
                    <span className="text-amber-500 font-bold">★</span>
                    <span>New</span>
                    <span className="text-[#9A5F08] font-semibold hover:underline">(Write a review)</span>
                  </a>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1E120D] mb-2 leading-tight flex items-center gap-2">
                {product.name} <Leaf className="w-5 h-5 sm:w-6 sm:h-6 text-[#5B7A1F] fill-[#5B7A1F]/20 shrink-0 inline-block" />
              </h1>

              {product.short_description && (
                <p className="text-base text-[#5A433B] leading-relaxed mb-3 font-normal">
                  {product.short_description}
                </p>
              )}
            </div>

            {/* Variants Selector (Handles Price, Pack Size & Add to Cart) */}
            <ProductVariantSelector variants={product.product_variants || []} productId={product.id} slug={product.slug || slug} />
          </div>
        </div>

        {/* Product Information, Specs, FAQs & Customer Reviews Tabs */}
        <ProductTabsSection
          productId={product.id}
          productName={product.name}
          description={product.description}
          shortDescription={product.short_description}
          specs={sortedInfo}
          faqs={displayedFaqs}
          reviews={reviews}
          isAuthenticated={isAuthenticated}
          averageRating={Number(product.average_rating) || 0}
        />

        {/* ── You May Also Like (5 items per row carousel with compact cards) ── */}
        {relatedProducts.length > 0 && (
          <RelatedProductsCarousel products={relatedProducts} />
        )}

      </div>
    </div>
  )
}
