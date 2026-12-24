import { ASSETS } from './assets'

export type FallbackProduct = {
  id: string
  name: string
  slug: string
  short_description: string
  description: string
  featured_image_url: string
  average_rating: number
  review_count: number
  use_global_faqs: boolean
  is_featured: boolean
  is_active: boolean
  categories: {
    id: string
    name: string
    slug: string
  }
  product_images: {
    id: string
    image_url: string
    sort_order: number
  }[]
  product_variants: {
    id: string
    variant_name: string
    price: number
    original_price: number
    stock_quantity: number
    is_active: boolean
  }[]
  product_information: {
    id: string
    label: string
    value: string
    title?: string
    content?: string
    display_order: number
  }[]
  product_faqs: {
    id: string
    question: string
    answer: string
    display_order: number
  }[]
}

/**
 * Built-in catalogue. It is shown while the database is not connected yet, and
 * supabase/complete_schema.sql seeds the same products.
 */
export const FALLBACK_CATEGORIES = [
  {
    id: 'cat-pumpkin-seeds',
    name: 'Pumpkin Seeds',
    slug: 'pumpkin-seeds',
    description: 'Raw, green and crunchy shelled pumpkin seeds.',
    image_url: ASSETS.categories.pumpkin,
  },
  {
    id: 'cat-chia-seeds',
    name: 'Chia Seeds',
    slug: 'chia-seeds',
    description: 'Tiny seeds that soak up liquid and add fibre to any meal.',
    image_url: ASSETS.categories.chia,
  },
  {
    id: 'cat-sunflower-seeds',
    name: 'Sunflower Seeds',
    slug: 'sunflower-seeds',
    description: 'Mild, nutty shelled sunflower seeds for snacking and cooking.',
    image_url: ASSETS.categories.sunflower,
  },
  {
    id: 'cat-other-seeds',
    name: 'Other Seeds',
    slug: 'other-seeds',
    description: 'More wholesome edible seeds and mixes.',
    image_url: ASSETS.categories.other,
  },
]

type SeedInput = {
  key: string
  name: string
  type: string
  short: string
  description: string
  image: string
  bowl: string
  /** [selling price, MRP] for 250g, 500g and 1kg */
  prices: [number, number][]
  faqs: [string, string][]
}

const PACKS = ['250g', '500g', '1kg']

function seedProduct({ key, name, type, short, description, image, bowl, prices, faqs }: SeedInput): FallbackProduct {
  return {
    id: `prod-${key}`,
    name,
    slug: `${key}-seeds`,
    short_description: short,
    description,
    featured_image_url: image,
    // Ratings stay empty until real customers leave approved reviews
    average_rating: 0,
    review_count: 0,
    use_global_faqs: false,
    is_featured: true,
    is_active: true,
    categories: { id: `cat-${key}-seeds`, name, slug: `${key}-seeds` },
    product_images: [
      { id: `img-${key}-1`, image_url: image, sort_order: 1 },
      { id: `img-${key}-2`, image_url: bowl, sort_order: 2 },
    ],
    product_variants: PACKS.map((pack, i) => ({
      id: `var-${key}-${pack}`,
      variant_name: pack,
      price: prices[i][0],
      original_price: prices[i][1],
      stock_quantity: 50,
      is_active: true,
    })),
    product_information: [
      { id: `info-${key}-1`, label: 'Type', value: type, display_order: 1 },
      { id: `info-${key}-2`, label: 'Ingredients', value: `100% ${name.toLowerCase()}`, display_order: 2 },
      { id: `info-${key}-3`, label: 'Pack Sizes', value: PACKS.join(', '), display_order: 3 },
      { id: `info-${key}-4`, label: 'Storage', value: 'Keep in an airtight jar in a cool, dry place', display_order: 4 },
    ],
    product_faqs: faqs.map(([question, answer], i) => ({ id: `faq-${key}-${i + 1}`, question, answer, display_order: i + 1 })),
  }
}

const STORAGE_FAQ: [string, string] = [
  'How should I store them?',
  'Close the pouch tightly or move the seeds to an airtight jar. Keep it in a cool, dry place and always use a dry spoon.',
]

export const FALLBACK_PRODUCTS: Record<string, FallbackProduct> = {
  'pumpkin-seeds': seedProduct({
    key: 'pumpkin',
    name: 'Pumpkin Seeds',
    type: 'Raw & Natural',
    short: 'Raw, shelled green pumpkin seeds with a mild, nutty crunch. Ready to snack on or sprinkle over any meal.',
    description: `Our pumpkin seeds are shelled, green and naturally crunchy, with nothing added.

Pumpkin seeds are a natural source of protein, magnesium and zinc. Eat a small handful as a snack, lightly roast them with salt, or add them to salads, oats, smoothies and laddoos.`,
    image: ASSETS.products.pumpkin,
    bowl: ASSETS.categories.pumpkin,
    prices: [[249, 299], [479, 579], [929, 1129]],
    faqs: [
      ['Are these pumpkin seeds roasted or salted?', 'No. They are raw and unsalted. You can dry roast them on a low flame for a few minutes if you like extra crunch.'],
      ['Do I need to peel them?', 'No. They are already shelled and ready to eat.'],
      STORAGE_FAQ,
    ],
  }),
  'chia-seeds': seedProduct({
    key: 'chia',
    name: 'Chia Seeds',
    type: 'Premium Quality',
    short: 'Tiny, versatile chia seeds that thicken into a gel when soaked. Great for puddings, smoothies and drinks.',
    description: `Clean, premium quality chia seeds with a neutral taste that goes with almost everything.

Chia seeds are a natural source of fibre and plant-based omega-3 (ALA). Soak them in water, milk or curd until they swell, then add them to smoothies, puddings, lemonade or breakfast bowls.`,
    image: ASSETS.products.chia,
    bowl: ASSETS.categories.chia,
    prices: [[299, 349], [569, 669], [1099, 1299]],
    faqs: [
      ['Do I have to soak chia seeds?', 'We recommend it. Soak 1 tablespoon in about 10 tablespoons of liquid for at least 20 to 30 minutes. They absorb a lot of water, so avoid eating them dry by the spoonful.'],
      ['Are chia seeds and sabja (basil) seeds the same?', 'No. They look similar but come from different plants. Sabja swells within minutes, while chia takes longer to soak.'],
      STORAGE_FAQ,
    ],
  }),
  'sunflower-seeds': seedProduct({
    key: 'sunflower',
    name: 'Sunflower Seeds',
    type: 'Raw & Natural',
    short: 'Shelled sunflower seeds with a soft bite and gentle nutty flavour. An easy everyday topping.',
    description: `Shelled, raw sunflower seeds that are ready to use straight from the pouch.

Sunflower seeds are a natural source of vitamin E and healthy fats. Toss them into salads, poha, oats and yogurt, bake them into bread, or dry roast them for a quick snack.`,
    image: ASSETS.products.sunflower,
    bowl: ASSETS.categories.sunflower,
    prices: [[199, 249], [379, 479], [729, 929]],
    faqs: [
      ['Are they already shelled?', 'Yes. The outer black and white shell is removed, so they are ready to eat.'],
      ['Can I use them in cooking?', 'Yes. Add them to breads, chutneys, salads and breakfast bowls, or dry roast them on a low flame.'],
      STORAGE_FAQ,
    ],
  }),
}

export function getFallbackProductBySlug(slug: string): FallbackProduct | undefined {
  return FALLBACK_PRODUCTS[slug]
}
