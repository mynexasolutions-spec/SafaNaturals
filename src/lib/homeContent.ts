import { ASSETS } from '@/constants/assets'
import { RECIPES } from '@/constants/journal'
import { isHomeIconName } from '@/lib/homeIconNames'

/**
 * Every editable piece of the storefront home page.
 *
 * HOME_DEFAULTS is the standard SAFA NATURALS design, used for a fresh install and for every section the
 * admin never touched. Whatever the admin saves is merged on top of it.
 * The admin form in /admin/home-customization is generated from this shape, so a new field added here
 * shows up in the admin automatically.
 */
export const HOME_DEFAULTS = {
  /** Order of the home page sections and whether each one is shown. */
  layout: [
    { id: 'hero', visible: true },
    { id: 'shopByCategory', visible: true },
    { id: 'about', visible: true },
    { id: 'bestsellers', visible: true },
    { id: 'benefits', visible: true },
    { id: 'routine', visible: true },
    { id: 'reviews', visible: true },
    { id: 'reels', visible: false },
    { id: 'faq', visible: false },
    { id: 'newsletter', visible: true },
  ],

  shopByCategory: {
    badge: 'Explore Our Range',
    title: 'Shop by Category',
    buttonLink: '/shop',
  },

  about: {
    badge: 'About Us',
    titleFirst: 'Pure Seeds,',
    titleHighlight: 'Real Nutrition',
    paragraph:
      'At SAFA NATURALS, we bring you premium quality edible seeds, carefully sourced from trusted farms and packed with nature’s goodness.',
    image: ASSETS.about,
    alt: 'Wooden bowl of pumpkin, chia and sunflower seeds on burlap',
    features: [
      { icon: 'Sprout', label: 'Farm Sourced' },
      { icon: 'Gem', label: 'Premium Grade' },
      { icon: 'Package', label: 'Hygienically Packed' },
      { icon: 'Truck', label: 'Fast Delivery' },
    ],
  },

  bestsellers: {
    titleFirst: 'Our',
    titleHighlight: 'Bestsellers',
    subtitle: 'Most loved, nutrient-rich seeds, packed with natural goodness.',
    buttonText: 'View All Products',
    buttonLink: '/shop',
    emptyText: 'No featured products to show here yet. Browse the full range in our shop.',
  },

  benefits: {
    badge: 'Health Benefits',
    titleFirst: 'Small Seeds,',
    titleHighlight: 'Big Benefits',
    image: ASSETS.benefitsBowl,
    items: [
      { icon: 'Heart', label: 'Heart Health' },
      { icon: 'ShieldCheck', label: 'Stronger Immunity' },
      { icon: 'Salad', label: 'Better Digestion' },
      { icon: 'Zap', label: 'Sustained Energy' },
      { icon: 'Smile', label: 'Healthy Skin & Hair' },
      { icon: 'Dumbbell', label: 'Bone Strength' },
    ],
  },

  routine: {
    badge: 'Ways to Enjoy',
    titleFirst: 'Add to Your',
    titleHighlight: 'Daily Routine',
    paragraph: 'Simple, delicious and healthy ways to include edible seeds in your everyday meals.',
    buttonText: 'Explore Recipes',
    buttonLink: '/recipes',
    tiles: RECIPES.map((recipe) => ({ title: recipe.label, image: recipe.image, href: `/recipes/${recipe.slug}` })),
  },

  reviews: {
    titleFirst: 'What Our',
    titleHighlight: 'Customers Say',
  },

  reels: {
    badge: 'Watch',
    titleFirst: 'Watch Our Latest',
    titleHighlight: 'Reels',
    subtitle: 'Quick ideas for using seeds every day. Tap any reel to watch with sound.',
  },

  faq: {
    badge: 'Got Questions?',
    titleLine1: 'Everything You Want',
    titleLine2: 'To',
    titleHighlight: 'Know',
    subtitle: "Quick answers about our seeds, delivery and payments. Can't find yours? Just ask.",
    trustBadges: [{ icon: 'Leaf', label: '100% Natural' }, { icon: 'ShieldCheck', label: 'Secure Checkout' }, { icon: 'Truck', label: 'Pan-India Delivery' }],
    helpTitle: 'Still have a question?',
    helpHours: 'Chat with us Mon – Sat, 9:00 AM – 7:00 PM IST',
    whatsappNumber: '917000434523',
    whatsappText: 'WhatsApp us',
    contactText: 'Contact page',
  },

  newsletter: {
    title: 'Stay Healthy, Stay Updated',
    subtitle: 'Get exclusive offers, new product updates and wellness tips.',
    placeholder: 'Enter your email address',
    buttonText: 'Subscribe',
    successText: "You're subscribed! Thank you for joining us.",
  },
  // Decorative artwork used across the whole website (not only the home page)
  accents: {
    leavesImage: ASSETS.leaves,
    seedsImage: ASSETS.seedsScatter,
  },
}

export type HomeContent = typeof HOME_DEFAULTS
export type HomeSectionKey = keyof HomeContent
export const HOME_SECTION_KEYS = Object.keys(HOME_DEFAULTS) as HomeSectionKey[]

/** Sections that can be reordered / hidden on the home page (ids used in `layout`). */
export const LAYOUT_SECTION_IDS = HOME_DEFAULTS.layout.map((item) => item.id)

const MAX_TEXT_LENGTH = 1200
/** Safety cap only: lists (photos, slides…) can hold this many items. */
export const MAX_LIST_ITEMS = 100

const isLinkKey = (key: string) => /(link|href)$/i.test(key)
const isImageKey = (key: string) => /^(src|image)$|Image$/.test(key)
const isIconKey = (key: string) => key === 'icon'

/** Internal paths and http(s) links only; anything else (javascript:, data:, //evil) is dropped. */
function safeLink(value: string) {
  if (value === '') return ''
  if (value.startsWith('/') && !value.startsWith('//')) return value
  if (/^https?:\/\//i.test(value)) return value
  return ''
}

/** Images must come from the site itself or from ImageKit (the only remote host next/image allows). */
function safeImage(value: string, fallback: string) {
  if (value.startsWith('/') && !value.startsWith('//')) return value
  if (/^https:\/\/ik\.imagekit\.io\//i.test(value)) return value
  return fallback
}

/**
 * Coerces `input` into the same shape and types as `template` (the matching default):
 * unknown keys are dropped, wrong types fall back to the default, text is trimmed and length-limited,
 * links and image URLs are validated, and lists keep their item shape.
 */
export function sanitizeLike<T>(input: unknown, template: T, key = ''): T {
  if (typeof template === 'string') {
    const text = typeof input === 'string' ? input.trim().slice(0, MAX_TEXT_LENGTH) : template
    if (isLinkKey(key)) return safeLink(text) as T
    if (isImageKey(key)) return safeImage(text, template) as T
    if (isIconKey(key)) return (isHomeIconName(text) ? text : template) as T
    return text as T
  }

  if (typeof template === 'boolean') {
    return (typeof input === 'boolean' ? input : template) as T
  }

  if (typeof template === 'number') {
    return (typeof input === 'number' && Number.isFinite(input) ? input : template) as T
  }

  if (Array.isArray(template)) {
    if (!Array.isArray(input)) return template
    const itemTemplate = template[0]
    if (itemTemplate === undefined) return [] as T
    return input.slice(0, MAX_LIST_ITEMS).map((item) => sanitizeLike(item, itemTemplate, key)) as T
  }

  if (template && typeof template === 'object') {
    const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
    const out: Record<string, unknown> = {}
    for (const [childKey, childTemplate] of Object.entries(template as Record<string, unknown>)) {
      out[childKey] = sanitizeLike(source[childKey], childTemplate, childKey)
    }
    return out as T
  }

  return template
}

/** Keeps each known section exactly once, in the admin's order, and appends any section that is missing. */
export function normalizeLayout(layout: HomeContent['layout']): HomeContent['layout'] {
  const seen = new Set<string>()
  const result: HomeContent['layout'] = []

  for (const item of layout) {
    if (LAYOUT_SECTION_IDS.includes(item.id) && !seen.has(item.id)) {
      seen.add(item.id)
      result.push({ id: item.id, visible: item.visible })
    }
  }
  for (const item of HOME_DEFAULTS.layout) {
    if (!seen.has(item.id)) result.push({ ...item })
  }
  return result
}

/** Stored (possibly partial or outdated) content merged onto the defaults. */
export function mergeHomeContent(stored: unknown): HomeContent {
  const source = stored && typeof stored === 'object' ? (stored as Record<string, unknown>) : {}
  const merged = {} as Record<string, unknown>
  for (const sectionKey of HOME_SECTION_KEYS) {
    merged[sectionKey] = sanitizeLike(source[sectionKey], HOME_DEFAULTS[sectionKey])
  }
  const content = merged as HomeContent
  content.layout = normalizeLayout(content.layout)
  return content
}
