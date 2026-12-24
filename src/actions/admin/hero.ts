'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'
import { DEFAULT_BANNER_VISIBILITY } from '@/lib/heroBanner'

export type HeroTextMode = 'global' | 'per_slide'

export type HeroGlobalText = {
  title: string
  subtitle: string
  button_text: string
  button_link: string
}

export type HeroConfig = {
  banner_visibility: number
  /** When false the storefront hero shows only the slide images (no headline, subtitle, buttons or badges). */
  show_text: boolean
  text_mode: HeroTextMode
  global_text: HeroGlobalText
}

const HERO_CONFIG_SLUG = '__system_hero_config__'

function sanitizeBrandName(text: string): string {
  return text
    .replace(/jaandaar\s*masal[ae]?/gi, 'SAFA Naturals')
    .replace(/jaandaar/gi, 'SAFA Naturals')
}

const DEFAULT_GLOBAL_TEXT: HeroGlobalText = {
  title: "Nature's Superfoods | for a Healthier You",
  subtitle: 'Pure, nutrient-rich pumpkin, chia, sunflower and more — wholesome seeds for daily nutrition, energy and long-term wellness.',
  button_text: 'Shop Now',
  button_link: '/shop',
}

const DEFAULT_HERO_CONFIG: HeroConfig = {
  banner_visibility: DEFAULT_BANNER_VISIBILITY,
  show_text: true,
  text_mode: 'per_slide',
  global_text: DEFAULT_GLOBAL_TEXT,
}

async function readHeroConfig(
  adminClient: ReturnType<typeof createAdminClient>
): Promise<HeroConfig> {
  const { data } = await adminClient
    .from('categories')
    .select('description')
    .eq('slug', HERO_CONFIG_SLUG)
    .maybeSingle()

  if (!data?.description) return DEFAULT_HERO_CONFIG

  try {
    const parsed = JSON.parse(data.description)
    const text = parsed?.global_text || {}

    return {
      banner_visibility:
        typeof parsed?.banner_visibility === 'number'
          ? Math.min(100, Math.max(0, Math.round(parsed.banner_visibility)))
          : DEFAULT_BANNER_VISIBILITY,
      show_text: parsed?.show_text !== false,
      text_mode: parsed?.text_mode === 'global' ? 'global' : 'per_slide',
      global_text: {
        title: typeof text.title === 'string' ? sanitizeBrandName(text.title) : DEFAULT_GLOBAL_TEXT.title,
        subtitle: typeof text.subtitle === 'string' ? sanitizeBrandName(text.subtitle) : DEFAULT_GLOBAL_TEXT.subtitle,
        button_text: typeof text.button_text === 'string' ? text.button_text : DEFAULT_GLOBAL_TEXT.button_text,
        button_link: typeof text.button_link === 'string' ? text.button_link : DEFAULT_GLOBAL_TEXT.button_link,
      },
    }
  } catch {
    return DEFAULT_HERO_CONFIG
  }
}

export async function getHeroConfig(): Promise<HeroConfig> {
  try {
    const adminClient = createAdminClient()
    return await readHeroConfig(adminClient)
  } catch {
    return DEFAULT_HERO_CONFIG
  }
}

async function saveHeroConfig(
  patch: Partial<HeroConfig>
): Promise<{ success: boolean; error?: string }> {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: UNAUTHORIZED_ERROR }
  }

  try {
    const adminClient = createAdminClient()
    const current = await readHeroConfig(adminClient)
    const next: HeroConfig = {
      banner_visibility: patch.banner_visibility ?? current.banner_visibility,
      show_text: patch.show_text ?? current.show_text,
      text_mode: patch.text_mode ?? current.text_mode,
      global_text: patch.global_text ?? current.global_text,
    }

    const { error } = await adminClient.from('categories').upsert(
      {
        slug: HERO_CONFIG_SLUG,
        name: 'System Hero Config',
        description: JSON.stringify(next),
        is_active: false,
      },
      { onConflict: 'slug' }
    )

    if (error) return { success: false, error: error.message }

    revalidatePath('/', 'layout')
    revalidatePath('/admin/hero-slides')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to save hero settings.' }
  }
}

// Global Text
export async function updateGlobalHeroText(data: {
  title: string
  subtitle: string
  button_text: string
  button_link: string
}) {
  return saveHeroConfig({
    global_text: {
      title: data.title || '',
      subtitle: data.subtitle || '',
      button_text: data.button_text || '',
      button_link: data.button_link || '',
    },
  })
}

export async function updateHeroTextMode(mode: 'global' | 'per_slide'): Promise<{ success: boolean; error?: string }> {
  if (mode !== 'global' && mode !== 'per_slide') {
    return { success: false, error: 'Invalid hero text mode.' }
  }
  return saveHeroConfig({ text_mode: mode })
}

export async function updateHeroShowText(show: boolean): Promise<{ success: boolean; error?: string }> {
  return saveHeroConfig({ show_text: Boolean(show) })
}

export async function updateHeroBannerVisibility(value: number): Promise<{ success: boolean; error?: string }> {
  if (!Number.isFinite(value)) return { success: false, error: 'Invalid banner visibility.' }
  return saveHeroConfig({ banner_visibility: Math.min(100, Math.max(0, Math.round(value))) })
}

export async function updateHeroSlideText(id: string, data: {
  title: string
  subtitle: string
  button_text: string
  button_link: string
}) {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: UNAUTHORIZED_ERROR }
  }

  const adminClient = createAdminClient()
  const { error } = await adminClient
    .from('hero_slides')
    .update({
      title: data.title,
      subtitle: data.subtitle,
      button_text: data.button_text,
      button_link: data.button_link,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}

const DEFAULT_HERO_DATA = [
  {
    image_url: '/images/safa/hero-desktop.webp',
    image_mobile_url: '/images/safa/hero-mobile.webp',
    title: "Nature's Superfoods | for a Healthier You",
    subtitle: 'Pure, nutrient-rich pumpkin, chia, sunflower and more — wholesome seeds for daily nutrition, energy and long-term wellness.',
    button_text: 'Shop Now',
    button_link: '/shop',
    is_active: true,
    display_order: 0,
  },
]

export type HeroLinkOption = { label: string; href: string }

export type HeroLinkOptions = {
  pages: HeroLinkOption[]
  categories: HeroLinkOption[]
  products: HeroLinkOption[]
}

const STATIC_LINK_PAGES: HeroLinkOption[] = [
  { label: 'Page: Home', href: '/' },
  { label: 'Page: Shop All (all products list)', href: '/shop' },
  { label: 'Page: About Us', href: '/about' },
  { label: 'Page: Contact', href: '/contact' },
]

/** Pages, categories and products an admin can point a hero image at. */
export async function getHeroLinkOptions(): Promise<HeroLinkOptions> {
  const options: HeroLinkOptions = { pages: STATIC_LINK_PAGES, categories: [], products: [] }

  try {
    const adminClient = createAdminClient()
    const [categories, products] = await Promise.all([
      adminClient.from('categories').select('name, slug').eq('is_active', true).order('name'),
      adminClient.from('products').select('name, slug').eq('is_active', true).order('name'),
    ])

    options.categories = (categories.data || []).map((c) => ({ label: `Category: ${c.name} (products list)`, href: `/shop?category=${c.slug}` }))
    options.products = (products.data || []).map((p) => ({ label: `Product: ${p.name}`, href: `/product/${p.slug}` }))
  } catch {
    // The picker still works with the static pages and a custom URL
  }

  return options
}

export async function getHeroSlides() {
  const adminClient = createAdminClient()
  
  const { data, error } = await adminClient
    .from('hero_slides')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) {
    return []
  }

  // If table is empty, auto-seed the standard slides so they appear in admin and DB
  if (!data || data.length === 0) {
    try {
      const { data: inserted } = await adminClient
        .from('hero_slides')
        .insert(DEFAULT_HERO_DATA)
        .select('*')
      if (inserted && inserted.length > 0) {
        return inserted
      }
    } catch (e) {
      console.warn('Auto-seed hero slides failed:', e)
    }
  }

  return (data || []).map((slide: any) => ({
    ...slide,
    title: typeof slide.title === 'string' ? sanitizeBrandName(slide.title) : slide.title,
    subtitle: typeof slide.subtitle === 'string' ? sanitizeBrandName(slide.subtitle) : slide.subtitle,
  }))
}

const MOBILE_COLUMN_MISSING =
  'The hero_slides table has no image_mobile_url column yet. Run supabase/migrations/20261101020000_hero_slides_mobile_image.sql in the Supabase SQL editor, then try again.'

function hasMissingMobileColumn(message: string) {
  return /image_mobile_url/i.test(message)
}

export async function saveHeroSlide(slide: {
  id?: string
  image_url: string
  /** undefined = leave as is, null/'' = clear (auto-crop desktop image), string = custom phone image */
  image_mobile_url?: string | null
  title: string
  subtitle: string
  button_text: string
  button_link: string
  is_active?: boolean
}) {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: UNAUTHORIZED_ERROR }
  }

  const adminClient = createAdminClient()

  // Only touch the column when the caller sent a value, so saves keep working before the migration is run.
  const mobileField =
    slide.image_mobile_url === undefined ? {} : { image_mobile_url: slide.image_mobile_url || null }

  if (slide.id) {
    // Update existing slide
    const { error } = await adminClient
      .from('hero_slides')
      .update({
        image_url: slide.image_url,
        ...mobileField,
        title: slide.title,
        subtitle: slide.subtitle,
        button_text: slide.button_text,
        button_link: slide.button_link,
        is_active: slide.is_active ?? true,
        updated_at: new Date().toISOString()
      })
      .eq('id', slide.id)

    if (error) {
      return { success: false, error: hasMissingMobileColumn(error.message) ? MOBILE_COLUMN_MISSING : error.message }
    }
  } else {
    // Create new slide
    const { count } = await adminClient
      .from('hero_slides')
      .select('*', { count: 'exact', head: true })

    const { error } = await adminClient
      .from('hero_slides')
      .insert([{
        image_url: slide.image_url,
        ...mobileField,
        title: slide.title,
        subtitle: slide.subtitle,
        button_text: slide.button_text,
        button_link: slide.button_link,
        is_active: true,
        display_order: count || 0
      }])

    if (error) {
      return { success: false, error: hasMissingMobileColumn(error.message) ? MOBILE_COLUMN_MISSING : error.message }
    }
  }

  revalidatePath('/', 'layout')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}

export async function createHeroSlide(imageUrl: string, slideData?: any) {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: UNAUTHORIZED_ERROR }
  }

  const adminClient = createAdminClient()
  const { count } = await adminClient
    .from('hero_slides')
    .select('*', { count: 'exact', head: true })

  const { error } = await adminClient
    .from('hero_slides')
    .insert([{
      image_url: imageUrl,
      title: slideData?.title || "Nature's Superfoods | for a Healthier You",
      subtitle: slideData?.subtitle || 'Pure, nutrient-rich pumpkin, chia, sunflower and more — wholesome seeds for daily nutrition, energy and long-term wellness.',
      button_text: slideData?.button_text || 'Shop Now',
      button_link: slideData?.button_link || '/shop',
      is_active: true,
      display_order: count || 0
    }])

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}

export async function deleteHeroSlide(id: string) {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: UNAUTHORIZED_ERROR }
  }

  const adminClient = createAdminClient()
  const { error } = await adminClient
    .from('hero_slides')
    .delete()
    .eq('id', id)

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}

export async function toggleHeroSlideStatus(id: string, isActive: boolean) {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: UNAUTHORIZED_ERROR }
  }

  const adminClient = createAdminClient()
  const { error } = await adminClient
    .from('hero_slides')
    .update({ is_active: isActive })
    .eq('id', id)

  if (error) return { success: false, error: error.message }

  revalidatePath('/', 'layout')
  revalidatePath('/admin/hero-slides')
  return { success: true }
}
