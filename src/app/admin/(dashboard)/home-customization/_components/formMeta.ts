import {
  Flower2,
  FolderTree,
  HelpCircle,
  Image as ImageIcon,
  Images,
  LayoutTemplate,
  Mail,
  Clapperboard,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  type LucideIcon,
} from 'lucide-react'

/** Friendly names for the fields the admin form generates from the content defaults. */
const LABELS: Record<string, string> = {
  badge: 'Small badge text',
  eyebrow: 'Small line above the heading',
  label: 'Text',
  titleFirst: 'Heading (first part)',
  titleHighlight: 'Heading (highlighted part)',
  titleLine1: 'Heading line 1',
  titleLine2: 'Heading line 2',
  line1: 'Heading line 1',
  line2: 'Heading line 2',
  line2First: 'Heading line 2 (first part)',
  line2Highlight: 'Heading line 2 (highlighted part)',
  title: 'Title',
  subtitle: 'Subtitle',
  paragraph: 'Paragraph',
  description: 'Description',
  desc: 'Description',
  detail: 'Description',
  caption: 'Caption (shown on the image)',
  alt: 'Image description (for Google and screen readers)',
  src: 'Image',
  image: 'Photo',
  tag: 'Tagline (shown on hover)',
  cta: 'Button text (shown on hover)',
  href: 'Opens when clicked',
  buttonText: 'Button text',
  buttonLink: 'Button opens',
  primaryText: 'Main button text',
  primaryLink: 'Main button opens',
  secondaryText: 'Second button text',
  secondaryLink: 'Second button opens',
  catalogButtonText: 'Catalog button text',
  emptyText: 'Text when there are no products',
  sealText: 'Text running around the seal',
  sealBadge: 'Badge under the seal',
  leavesImage: 'Leaves corner image',
  seedsImage: 'Scattered seeds image (newsletter)',
  helpTitle: 'Help card title',
  helpHours: 'Support hours line',
  whatsappNumber: 'WhatsApp number (with country code)',
  whatsappText: 'WhatsApp button text',
  contactText: 'Contact button text',
  placeholder: 'Email box placeholder',
  successText: 'Message after subscribing',
  privacy: 'Privacy note',
  heading: 'Heading',
  body: 'Text',
  siteName: 'Brand name',
  logoImage: 'Logo for light backgrounds',
  logoOnDarkImage: 'Logo for dark backgrounds (footer)',
  iconImage: 'Small round icon',
  pinCode: 'PIN code',
  workingHours: 'Working hours',
  instagramLink: 'Instagram page',
  facebookLink: 'Facebook page',
  youtubeLink: 'YouTube channel',
  linksTitle: 'Heading of the first list',
  supportTitle: 'Heading of the contact details',
  policiesTitle: 'Heading of the policies list',
  copyright: 'Copyright line (after the year and brand name)',
  stepsTitleFirst: 'Steps heading (first part)',
  stepsTitleHighlight: 'Steps heading (highlighted part)',
  nutrients: 'Main nutrients',
  howToEat: 'How to eat it',
  noteTitle: 'Heading of the note',
  seoTitle: 'Google title',
  seoDescription: 'Google description',
  homeTitle: 'Home page: Google title',
  homeDescription: 'Home page: Google description',
  shareTitle: 'Title when the site is shared (WhatsApp, Facebook…)',
  shareDescription: 'Text when the site is shared',
  name: 'Name',
  time: 'Time needed',
  serves: 'Serves',
  intro: 'Short introduction',
  ingredients: 'Ingredients',
  steps: 'Method',
  excerpt: 'Short summary (shown on the blog page)',
  read_time: 'Reading time',
  is_active: 'Show on the website',
}

const SECTION_LABELS: Record<string, string> = {
  'footer.paragraph': 'Text under the logo',
  'benefitsPage.body': 'Text under the seeds',
  'benefitsPage.title': 'Seed name',
  'policyHelp.contactText': 'Link to the contact page',
}

const HINTS: Record<string, string> = {
  titleHighlight: 'This part of the heading is shown in the highlight colour.',
  whatsappNumber: 'Digits only, e.g. 917000434523',
  body: 'An empty line starts a new paragraph. Start a line with "- " for a bullet point.',
  ingredients: 'One ingredient per line.',
  steps: 'One step per line.',
  seoTitle: 'Shown in Google results and the browser tab. Best under 60 characters.',
  seoDescription: 'Shown under the title in Google results. Best under 160 characters.',
  keywords: 'Separate with commas.',
  instagramLink: 'Leave empty to hide the icon. The same goes for Facebook and YouTube.',
  'shippingPolicy.body': 'An empty line starts a new paragraph, "- " starts a bullet point. {shipping charges} is replaced with the charges from Delivery Settings.',
  'productPage.subtitle': '{free shipping} is replaced with the free shipping limit from Delivery Settings.',
}

const IMAGE_HINTS: Record<string, string> = {
  'about.image': 'Landscape photo (3:2), at least 1200px wide. Keep the top-left corner simple, the round logo sits there.',
  'benefits.image': 'Use an image WITHOUT background (transparent PNG or WebP), about 1200px wide.',
  'routine.image': 'Square photo (1:1), about 1000×1000px. The sides are cut at an angle, so keep the food in the centre.',
  'accents.leavesImage': 'Use an image WITHOUT background (transparent PNG or WebP). Shown in the corners across the website.',
  'accents.seedsImage': 'Use an image WITHOUT background (transparent PNG or WebP). Shown on the right of the newsletter bar.',
  'brand.logoImage': 'Wide logo without background (transparent PNG), about 960px wide.',
  'brand.logoOnDarkImage': 'The same logo in light colours, for the dark green footer.',
  'brand.iconImage': 'Square, without background. Also used where a product has no photo.',
  'recipes.image': 'Square photo (1:1), about 1000×1000px.',
  'blog_posts.image': 'Landscape photo (3:2), at least 1200px wide.',
}

export type ImagePreview = { ratio: string; cover: boolean; width: string }

/** The preview box matches how the image is shown on the site (same shape, same crop). */
const IMAGE_PREVIEWS: Record<string, ImagePreview> = {
  'about.image': { ratio: '3 / 2', cover: true, width: 'w-36 sm:w-44' },
  'benefits.image': { ratio: '3 / 2', cover: false, width: 'w-36 sm:w-44' },
  'routine.image': { ratio: '1 / 1', cover: true, width: 'w-28 sm:w-36' },
  'accents.leavesImage': { ratio: '1 / 1', cover: false, width: 'w-28 sm:w-36' },
  'accents.seedsImage': { ratio: '1 / 1', cover: false, width: 'w-28 sm:w-36' },
  'brand.logoImage': { ratio: '4 / 1', cover: false, width: 'w-44' },
  'brand.logoOnDarkImage': { ratio: '4 / 1', cover: false, width: 'w-44 bg-forest' },
  'brand.iconImage': { ratio: '1 / 1', cover: false, width: 'w-24' },
  'recipes.image': { ratio: '1 / 1', cover: true, width: 'w-28 sm:w-36' },
  'blog_posts.image': { ratio: '3 / 2', cover: true, width: 'w-36 sm:w-44' },
}

const DEFAULT_IMAGE_PREVIEW: ImagePreview = { ratio: '8 / 5', cover: false, width: 'w-32' }

export const imagePreview = (section: string, key: string): ImagePreview =>
  IMAGE_PREVIEWS[`${section}.${key}`] ?? DEFAULT_IMAGE_PREVIEW

export const fieldLabel = (section: string, key: string) =>
  SECTION_LABELS[`${section}.${key}`] ??
  LABELS[key] ??
  key
    .replace(/([a-z])([A-Z0-9])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())

export const fieldHint = (section: string, key: string) => HINTS[`${section}.${key}`] ?? HINTS[key]
export const imageHint = (section: string, key: string) => IMAGE_HINTS[`${section}.${key}`]

/** Rules for lists: what an item is called, and whether the admin can add / remove / reorder them. */
export const ARRAY_RULES: Record<string, { item: string; fixed?: boolean; max?: number }> = {
  features: { item: 'Feature', fixed: true },
  items: { item: 'Benefit', fixed: true },
  tiles: { item: 'Photo' },
  trustBadges: { item: 'Badge' },
  menu: { item: 'Menu link', max: 8 },
  links: { item: 'Link' },
  policyLinks: { item: 'Policy link' },
  steps: { item: 'Step' },
  seeds: { item: 'Seed' },
  highlights: { item: 'Highlight', fixed: true },
  promises: { item: 'Promise', fixed: true },
  policySections: { item: 'Section' },
  sections: { item: 'Section' },
}

export type SectionTab = {
  key: string
  label: string
  description: string
  Icon: LucideIcon
  /** Where the content that is NOT edited here lives (products, reels, FAQs…). */
  note?: { text: string; href: string; linkText: string }
  /** Website page this section is on (the home page if empty), used by the live preview and "View on website" */
  path?: string
  /** Element on that page to scroll to */
  anchor?: string
}

export const SECTION_TABS: SectionTab[] = [
  {
    key: 'layout',
    label: 'Sections & Order',
    description: 'Show, hide and reorder the sections of the home page.',
    Icon: LayoutTemplate,
  },
  {
    key: 'hero',
    label: 'Hero Banner',
    description: 'The big banner at the top of the home page.',
    Icon: ImageIcon,
  },
  {
    key: 'shopByCategory',
    label: 'Shop by Category',
    description: 'Heading above the category cards.',
    Icon: FolderTree,
    anchor: 'shop-by-category',
    note: { text: 'The category cards come from your categories.', href: '/admin/categories', linkText: 'Edit categories' },
  },
  {
    key: 'about',
    label: 'About Us',
    description: 'Photo, short story and the four feature icons.',
    Icon: Images,
    anchor: 'about',
  },
  {
    key: 'bestsellers',
    label: 'Our Bestsellers',
    description: 'Heading and texts of the product carousel.',
    Icon: ShoppingBag,
    anchor: 'bestsellers',
    note: { text: 'The products shown are the ones marked Featured.', href: '/admin/products', linkText: 'Edit products' },
  },
  {
    key: 'benefits',
    label: 'Health Benefits',
    description: 'The dark banner with six benefit icons.',
    Icon: ShieldCheck,
    anchor: 'benefits',
  },
  {
    key: 'routine',
    label: 'Daily Routine',
    description: 'Recipe photos and the recipes button.',
    Icon: Sparkles,
    anchor: 'routine',
  },
  {
    key: 'reviews',
    label: 'Customer Reviews',
    description: 'Heading above the reviews. The section is hidden until you approve a review with text.',
    Icon: Star,
    anchor: 'reviews',
    note: { text: 'Reviews are approved in Reviews.', href: '/admin/reviews', linkText: 'Manage reviews' },
  },
  {
    key: 'reels',
    label: 'Reels',
    description: 'Heading above the reels carousel.',
    Icon: Clapperboard,
    anchor: 'reels',
    note: { text: 'The videos themselves are managed in Reels.', href: '/admin/reels', linkText: 'Manage reels' },
  },
  {
    key: 'faq',
    label: 'FAQs',
    description: 'Heading, trust badges and the help card.',
    Icon: HelpCircle,
    anchor: 'faqs',
    note: { text: 'The questions and answers are managed in Global FAQs.', href: '/admin/global-faqs', linkText: 'Manage FAQs' },
  },
  {
    key: 'newsletter',
    label: 'Newsletter',
    description: 'Newsletter sign-up banner at the bottom.',
    Icon: Mail,
    anchor: 'newsletter',
  },
  {
    key: 'accents',
    label: 'Corner Images',
    description: 'All the decorative corner images of the website, in one place. Always use images without a background (transparent PNG), otherwise a coloured box shows behind them.',
    Icon: Flower2,
  },
]

/** Names used in the Sections & Order tab. */
export const LAYOUT_LABELS: Record<string, { label: string; Icon: LucideIcon }> = {
  hero: { label: 'Hero Banner', Icon: ImageIcon },
  shopByCategory: { label: 'Shop by Category', Icon: FolderTree },
  about: { label: 'About Us', Icon: Images },
  bestsellers: { label: 'Our Bestsellers (products)', Icon: ShoppingBag },
  benefits: { label: 'Health Benefits', Icon: ShieldCheck },
  routine: { label: 'Daily Routine (recipes)', Icon: Sparkles },
  reviews: { label: 'Customer Reviews', Icon: Star },
  reels: { label: 'Reels', Icon: Clapperboard },
  faq: { label: 'FAQs', Icon: HelpCircle },
  newsletter: { label: 'Newsletter', Icon: Mail },
}
