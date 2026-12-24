import { Fragment, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getHomeContent } from '@/actions/admin/homeContent'
import { getActiveReels } from '@/actions/admin/reels'
import { getActiveGlobalFaqs } from '@/actions/global_faqs'
import { HeroSection } from '@/components/storefront/HeroSection'
import { ShopByCategory } from '@/components/storefront/ShopByCategory'
import { AboutSection } from '@/components/storefront/AboutSection'
import { BestsellersSection } from '@/components/storefront/BestsellersSection'
import { BenefitsBanner } from '@/components/storefront/BenefitsBanner'
import { DailyRoutineSection } from '@/components/storefront/DailyRoutineSection'
import { CustomerReviews } from '@/components/storefront/CustomerReviews'
import { ReelsSection } from '@/components/storefront/ReelsSection'
import { HomeFaqSection } from '@/components/storefront/HomeFaqSection'
import { BottomBanner } from '@/components/storefront/BottomBanner'
import { FALLBACK_PRODUCTS } from '@/constants/fallbackProducts'
import { CARD_COLUMNS, toCardProduct, type CardProduct, type ProductRow } from '@/lib/productCard'

export const metadata = {
  // `absolute` skips the "| SAFA Naturals" suffix, because the brand is already in this title
  title: { absolute: 'SAFA Naturals — Premium Pumpkin, Chia & Sunflower Seeds' },
  description:
    'Buy premium edible seeds online from SAFA Naturals. Pure pumpkin, chia and sunflower seeds in 250g, 500g and 1kg packs, delivered across India.',
  alternates: { canonical: '/' },
}

export const dynamic = 'force-dynamic'

/** Products marked Featured in the admin. The built-in catalogue is only used while the database is unreachable. */
async function getBestsellers(): Promise<CardProduct[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('products')
      .select(CARD_COLUMNS)
      .eq('is_active', true)
      .eq('is_featured', true)
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data as ProductRow[]).map(toCardProduct)
  } catch {
    return Object.values(FALLBACK_PRODUCTS).filter((p) => p.is_featured).map(toCardProduct)
  }
}

export default async function HomePage() {
  const [products, reels, faqs, content] = await Promise.all([getBestsellers(), getActiveReels(), getActiveGlobalFaqs(), getHomeContent()])

  // Section order and visibility are controlled in Admin > Home Customization
  const sections: Record<string, ReactNode> = {
    hero: <HeroSection />,
    shopByCategory: <ShopByCategory content={content.shopByCategory} />,
    about: <AboutSection content={content.about} />,
    bestsellers: <BestsellersSection products={products} content={content.bestsellers} />,
    benefits: <BenefitsBanner content={content.benefits} />,
    routine: <DailyRoutineSection content={content.routine} />,
    reviews: <CustomerReviews content={content.reviews} />,
    reels: <ReelsSection reels={reels} content={content.reels} />,
    faq: <HomeFaqSection faqs={faqs} content={content.faq} />,
    newsletter: <BottomBanner content={content.newsletter} />,
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#FDF6EF]">
      {content.layout
        .filter((item) => item.visible && sections[item.id])
        .map((item) => (
          <Fragment key={item.id}>{sections[item.id]}</Fragment>
        ))}
    </div>
  )
}
