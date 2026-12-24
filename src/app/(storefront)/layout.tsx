import { Navbar } from '@/components/storefront/Navbar'
import { CornerAccentsProvider } from '@/components/storefront/CornerAccents'
import { getCornerAccents } from '@/lib/cornerAccents'
import { Footer } from '@/components/storefront/Footer'
import { CartProvider } from '@/contexts/CartContext'
import { getCartCount } from '@/actions/cart'
import { AnnouncementBar } from '@/components/storefront/AnnouncementBar'
import { FloatingContact } from '@/components/storefront/FloatingContact'
import { ScrollReveal } from '@/components/storefront/ScrollReveal'
import { ScrollToTop } from '@/components/storefront/ScrollToTop'
import { MobileBottomBar } from '@/components/storefront/MobileBottomBar'
import { PageTransitionLoader } from '@/components/storefront/PageTransitionLoader'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getEffectiveUser } from '@/lib/userAuth'
import { FALLBACK_CATEGORIES } from '@/constants/fallbackProducts'
import { getShippingConfig } from '@/actions/shipping'
import { ShippingConfigProvider } from '@/contexts/ShippingConfigContext'

export const metadata = {
  title: {
    template: '%s | SAFA Naturals',
    default: 'SAFA Naturals | Premium Edible Seeds',
  },
  description: 'Premium pumpkin, chia and sunflower seeds for daily nutrition, delivered across India.',
}

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const shippingConfig = await getShippingConfig()
  let cartCount = 0
  let isLoggedIn = false
  let currentUser: { name: string; email: string; role?: string } | null = null
  let categories: { name: string; slug: string; description?: string | null; image_url?: string | null; badge_text?: string | null }[] = FALLBACK_CATEGORIES

  try {
    try {
      const adminClient = createAdminClient()
      const loadCategories = (columns: string) =>
        adminClient
          .from('categories')
          .select(columns)
          .eq('is_active', true)
          .not('slug', 'like', '__system_%')
          .order('name')

      const withTags = await loadCategories('name, slug, description, image_url, badge_text')
      // badge_text column not created yet (migration pending): keep the menu working without tags
      const data = withTags.error
        ? (await loadCategories('name, slug, description, image_url')).data
        : withTags.data
      if (data && data.length > 0) {
        categories = data as unknown as typeof categories
      }
    } catch {
      // Fallback
    }

    cartCount = await getCartCount()

    const authUser = await getEffectiveUser()
    if (authUser) {
      isLoggedIn = true
      currentUser = {
        name: authUser.full_name,
        email: authUser.email,
        role: authUser.role,
      }
    }
  } catch {
    // Safe offline fallback
  }

  const cornerAccents = await getCornerAccents()

  return (
    <CornerAccentsProvider accents={cornerAccents}>
    <ShippingConfigProvider config={shippingConfig}>
    <CartProvider initialCount={cartCount}>
      <div className="fluid-type min-h-screen flex flex-col bg-[#FDF6EF]">
        <AnnouncementBar />
        <Navbar isLoggedIn={isLoggedIn} user={currentUser} categories={categories} />
        <main className="flex-grow">{children}</main>
        <Footer />
        <FloatingContact />
        <ScrollToTop />
        <MobileBottomBar />
        <PageTransitionLoader />
        <ScrollReveal />
      </div>
    </CartProvider>
    </ShippingConfigProvider>
    </CornerAccentsProvider>
  )
}
