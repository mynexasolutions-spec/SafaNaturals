import { getHeroSlides, getHeroConfig } from '@/actions/admin/hero'
import { HeroBackgroundSlider, HeroSlideItem, GlobalHeroText } from '@/components/storefront/HeroBackgroundSlider'
import { getMobileSlideUrl } from '@/lib/imageUtils'
import { DEFAULT_BANNER_VISIBILITY } from '@/lib/heroBanner'
import { withDraftRows } from '@/lib/preview'
import { ASSETS } from '@/constants/assets'

export const dynamic = 'force-dynamic'

const DEFAULT_HERO_SLIDES: HeroSlideItem[] = [
  {
    id: 'default-seeds',
    image_url: ASSETS.heroDesktop,
    image_mobile_url: ASSETS.heroMobile,
    tag: 'Premium Edible Seeds',
    title: "Nature's Superfoods | for a Healthier You",
    subtitle: 'Pure, nutrient-rich pumpkin, chia, sunflower and more — wholesome seeds for daily nutrition, energy and long-term wellness.',
    button_text: 'Shop Now',
    button_link: '/shop',
    text_mode: 'per_slide',
    is_active: true,
  },
  {
    id: 'default-breakfast',
    image_url: ASSETS.hero2Desktop,
    image_mobile_url: ASSETS.hero2Mobile,
    tag: 'Easy Daily Nutrition',
    title: 'Start Your Day | the Healthy Way',
    subtitle: 'Add a spoonful of seeds to yogurt, oats or a smoothie for a simple, nourishing breakfast.',
    button_text: 'See Recipes',
    button_link: '/recipes',
    text_mode: 'per_slide',
    is_active: true,
  },
  {
    id: 'default-pure',
    image_url: ASSETS.hero3Desktop,
    image_mobile_url: ASSETS.hero3Mobile,
    tag: 'No Preservatives',
    title: 'Pure, Whole Seeds, | Nothing Added',
    subtitle: 'Clean pumpkin, chia and sunflower seeds, sealed in resealable pouches of 250g, 500g and 1kg.',
    button_text: 'Shop Now',
    button_link: '/shop',
    text_mode: 'per_slide',
    is_active: true,
  },
]

export async function HeroSection() {
  let activeSlides: HeroSlideItem[] = []
  let textMode: 'global' | 'per_slide' = 'per_slide'
  let showText = true
  let bannerVisibility = DEFAULT_BANNER_VISIBILITY
  let globalText: GlobalHeroText = {
    title: "Nature's Superfoods | for a Healthier You",
    subtitle: 'Pure, nutrient-rich pumpkin, chia, sunflower and more — wholesome seeds for daily nutrition, energy and long-term wellness.',
    button_text: 'Shop Now',
    button_link: '/shop',
  }

  try {
    const [slides, heroConfig] = await Promise.all([getHeroSlides(), getHeroConfig()])

    textMode = heroConfig.text_mode
    showText = heroConfig.show_text
    bannerVisibility = heroConfig.banner_visibility
    globalText = heroConfig.global_text

    if (slides && slides.length > 0) {
      const filtered = (await withDraftRows<any>('hero_slides', slides)).filter((s) => s.is_active)
      if (filtered.length > 0) {
        activeSlides = filtered.map((s: any) => ({
          ...s,
          image_mobile_url: s.image_mobile_url || getMobileSlideUrl(s.image_url),
        }))
      }
    }
  } catch (error) {
    console.warn('Error fetching hero slides, falling back to defaults:', error instanceof Error ? error.message : error)
  }

  // If no active slides from database, use rich default curated slides
  if (activeSlides.length === 0) {
    activeSlides = DEFAULT_HERO_SLIDES
    textMode = 'per_slide'
  }

  return (
    <HeroBackgroundSlider
      slides={activeSlides}
      textMode={textMode}
      globalText={globalText}
      showText={showText}
      bannerVisibility={bannerVisibility}
    />
  )
}
