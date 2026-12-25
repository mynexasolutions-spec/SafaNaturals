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
 * Built-in catalogue. It is shown while the database is not connected yet.
 * supabase/complete_schema.sql still seeds only the first three products and their categories,
 * so add the others there (or in the admin) before the database goes live.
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
    id: 'cat-flax-seeds',
    name: 'Flax Seeds',
    slug: 'flax-seeds',
    description: 'Nutty brown alsi for atta, smoothies and laddoos.',
    image_url: ASSETS.categories.flax,
  },
  {
    id: 'cat-sesame-seeds',
    name: 'Sesame Seeds',
    slug: 'sesame-seeds',
    description: 'White til for laddoos, chikki, chutneys and tadka.',
    image_url: ASSETS.categories.sesame,
  },
  {
    id: 'cat-quinoa-seeds',
    name: 'Quinoa Seeds',
    slug: 'quinoa-seeds',
    description: 'Light, fluffy grains that cook like rice.',
    image_url: ASSETS.categories.quinoa,
  },
  {
    id: 'cat-halim-seeds',
    name: 'Halim Seeds',
    slug: 'halim-seeds',
    description: 'Small red aliv seeds for laddoos, kheer and drinks.',
    image_url: ASSETS.categories.halim,
  },
  {
    id: 'cat-mix-seeds',
    name: 'Mix Seeds',
    slug: 'mix-seeds',
    description: 'Several wholesome seeds together in one pouch.',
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
  /** Second gallery photo, when there is one */
  bowl?: string
  /** Defaults to "100% <name>" */
  ingredients?: string
  /** [selling price, MRP] for 250g, 500g and 1kg */
  prices: [number, number][]
  faqs: [string, string][]
}

const PACKS = ['250g', '500g', '1kg']

function seedProduct({ key, name, type, short, description, image, bowl, ingredients, prices, faqs }: SeedInput): FallbackProduct {
  // Every product has a category with the same slug
  const category = FALLBACK_CATEGORIES.find((c) => c.slug === `${key}-seeds`)!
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
    categories: { id: category.id, name: category.name, slug: category.slug },
    product_images: [
      { id: `img-${key}-1`, image_url: image, sort_order: 1 },
      ...(bowl ? [{ id: `img-${key}-2`, image_url: bowl, sort_order: 2 }] : []),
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
      { id: `info-${key}-2`, label: 'Ingredients', value: ingredients ?? `100% ${name.toLowerCase()}`, display_order: 2 },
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
  'flax-seeds': seedProduct({
    key: 'flax',
    name: 'Flax Seeds (Alsi)',
    type: '100% Natural',
    short: 'Brown flax seeds, known as alsi at home. Nutty in taste and easy to grind into atta, smoothies and laddoos.',
    description: `Whole brown flax seeds (alsi) with a warm, nutty taste and nothing added.

Flax seeds are a natural source of fibre and plant-based omega-3 (ALA). Dry roast and grind them, then stir a spoonful into atta, curd, smoothies, chutneys or laddoos.`,
    image: ASSETS.products.flax,
    bowl: ASSETS.categories.flax,
    ingredients: '100% flax seeds',
    prices: [[99, 149], [179, 279], [329, 529]],
    faqs: [
      ['Should I eat flax seeds whole or ground?', 'Ground is better, because whole seeds often pass through undigested. Grind a small batch at a time and keep it in the fridge.'],
      ['Can I add them to roti atta?', 'Yes. Mix 1 to 2 tablespoons of ground flax seeds into the atta for a family meal.'],
      STORAGE_FAQ,
    ],
  }),
  'sesame-seeds': seedProduct({
    key: 'sesame',
    name: 'Sesame Seeds (White Til)',
    type: '100% Natural',
    short: 'White sesame seeds (safed til) for laddoos, chikki, chutneys and tadka. Lovely when lightly toasted.',
    description: `Clean white sesame seeds (safed til) with a mild flavour that turns rich and nutty when toasted.

Sesame seeds are a natural source of calcium, iron and healthy fats. Use them in til laddoos, chikki, gajak, chutneys and gravies, or sprinkle them over salads and breads.`,
    image: ASSETS.products.sesame,
    bowl: ASSETS.categories.sesame,
    ingredients: '100% white sesame seeds',
    prices: [[149, 199], [279, 379], [529, 729]],
    faqs: [
      ['How do I toast sesame seeds?', 'Stir them in a dry pan on a low flame for 2 to 3 minutes, until they smell nutty and start to pop. Take them off the heat straight away.'],
      ['Are they suitable for people with allergies?', 'Sesame is a common allergen. Please avoid this product if you are allergic to sesame.'],
      STORAGE_FAQ,
    ],
  }),
  'quinoa-seeds': seedProduct({
    key: 'quinoa',
    name: 'Quinoa Seeds',
    type: '100% Natural',
    short: 'Light, fluffy quinoa that cooks like rice. Good for pulao, khichdi, upma and salads.',
    description: `Quinoa with a light, fluffy texture and a mild taste that takes on any masala.

Quinoa is a natural source of plant protein and fibre. Cook it like rice and use it in pulao, khichdi, upma, salads and breakfast bowls.`,
    image: ASSETS.products.quinoa,
    bowl: ASSETS.categories.quinoa,
    prices: [[179, 229], [339, 439], [649, 849]],
    faqs: [
      ['How do I cook quinoa?', 'Rinse it well, then simmer 1 cup of quinoa in 2 cups of water for about 15 minutes. Rest it covered for 5 minutes and fluff it with a fork.'],
      ['Why should I rinse it first?', 'Quinoa has a natural coating that can taste bitter. Rinsing it under running water removes it.'],
      STORAGE_FAQ,
    ],
  }),
  'halim-seeds': seedProduct({
    key: 'halim',
    name: 'Halim Seeds',
    type: '100% Natural',
    short: 'Small red halim seeds, also called aliv or garden cress seeds. Traditionally used in laddoos, kheer and drinks.',
    description: `Small, reddish-brown halim seeds, also known as aliv or garden cress seeds, with a light peppery taste.

Halim seeds are a natural source of iron and are a familiar part of many Indian kitchens. Soak them until they swell, then add them to milk, lemon water, kheer or coconut laddoos.`,
    image: ASSETS.products.halim,
    bowl: ASSETS.categories.halim,
    prices: [[149, 199], [279, 379], [529, 729]],
    faqs: [
      ['How do I use halim seeds?', 'Soak 1 teaspoon in half a cup of water or milk for at least 1 to 2 hours. They swell into a soft gel that you can add to drinks, kheer or laddoos.'],
      ['Can I eat them during pregnancy?', 'Please ask your doctor first. Halim seeds are usually not advised during pregnancy.'],
      STORAGE_FAQ,
    ],
  }),
  'mix-seeds': seedProduct({
    key: 'mix',
    name: 'Mix Seeds',
    type: '100% Natural',
    short: 'A ready mix of wholesome edible seeds in one pouch. Sprinkle a spoonful over any meal.',
    description: `A crunchy mix of edible seeds in one pouch, so you do not have to open several packs.

Seed mixes are a natural source of fibre, plant protein and healthy fats. Sprinkle a spoonful over curd, oats, salads, poha or soup, or lightly roast the mix for a quick snack.`,
    image: ASSETS.products.mix,
    bowl: ASSETS.categories.other,
    ingredients: 'Mix of edible seeds. See the pack for the full list',
    prices: [[249, 299], [479, 579], [929, 1129]],
    faqs: [
      ['How much should I eat in a day?', 'About 1 to 2 tablespoons a day is a sensible amount for most adults. Start small if you are new to seeds, and drink enough water.'],
      ['Which seeds are in the mix?', 'The full ingredient list is printed on the pack. If you have an allergy, please message us before you order.'],
      STORAGE_FAQ,
    ],
  }),
}

export function getFallbackProductBySlug(slug: string): FallbackProduct | undefined {
  return FALLBACK_PRODUCTS[slug]
}
