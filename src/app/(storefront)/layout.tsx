import { Navbar } from '@/components/storefront/Navbar'
import { SiteShell } from '@/components/storefront/SiteShell'
import { Footer } from '@/components/storefront/Footer'
import { CartProvider } from '@/contexts/CartContext'
import { getCartCount } from '@/actions/cart'
import { AnnouncementBar } from '@/components/storefront/AnnouncementBar'
import { FloatingContact } from '@/components/storefront/FloatingContact'
import { ScrollReveal } from '@/components/storefront/ScrollReveal'
import { ScrollToTop } from '@/components/storefront/ScrollToTop'
import { MobileBottomBar } from '@/components/storefront/MobileBottomBar'
import { PageTransitionLoader } from '@/components/storefront/PageTransitionLoader'
import { createAdminClient } from '@/lib/supabase/admin'
import { withDraftRows } from '@/lib/preview'
import { getEffectiveUser } from '@/lib/userAuth'
import { FALLBACK_CATEGORIES } from '@/lib/fallbackCatalog'
import { getShippingConfig } from '@/actions/shipping'
import { ShippingConfigProvider } from '@/contexts/ShippingConfigContext'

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
      const { data } = await adminClient
        .from('categories')
        .select('id, name, slug, description, image_url, badge_text, is_active')
        .eq('is_active', true)
        .order('display_order')
        .order('name')
      if (data && data.length > 0) {
        categories = (await withDraftRows('categories', data)).filter((category) => category.is_active)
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

  return (
    <SiteShell>
    <ShippingConfigProvider config={shippingConfig}>
    <CartProvider initialCount={cartCount}>
      <div className="fluid-type min-h-screen flex flex-col bg-page">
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
    </SiteShell>
  )
}
