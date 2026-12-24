import { ASSETS } from './assets'

export type Recipe = {
  slug: string
  name: string
  /** Short label used on the home page cards */
  label: string
  image: string
  time: string
  serves: string
  intro: string
  ingredients: string[]
  steps: string[]
  productSlug: string
  productName: string
}

export const RECIPES: Recipe[] = [
  {
    slug: 'berry-chia-smoothie',
    name: 'Berry Chia Smoothie',
    label: 'Smoothies',
    image: ASSETS.recipes.smoothie,
    time: '10 min + soaking',
    serves: 'Serves 2',
    intro: 'A thick, fruity smoothie that keeps well in the fridge for a quick breakfast.',
    ingredients: ['1 tablespoon chia seeds', '1/2 cup water, for soaking', '1 cup mixed berries, fresh or frozen', '1 ripe banana', '1 cup chilled milk or plant milk', '1 teaspoon honey, optional'],
    steps: ['Soak the chia seeds in the water for 20 to 30 minutes, stirring once so they do not clump.', 'Blend the berries, banana, milk and honey until smooth.', 'Stir in most of the soaked chia, pour into glasses and top with the rest.'],
    productSlug: 'chia-seeds',
    productName: 'Chia Seeds',
  },
  {
    slug: 'crunchy-seed-salad',
    name: 'Crunchy Seed Garden Salad',
    label: 'Salads',
    image: ASSETS.recipes.salad,
    time: '15 min',
    serves: 'Serves 2',
    intro: 'Fresh greens with a warm, toasted seed crunch in every bite.',
    ingredients: ['3 cups mixed salad leaves', '1 cucumber, sliced', '8 cherry tomatoes, halved', '1 small carrot, cut into thin strips', '2 tablespoons pumpkin seeds', '2 tablespoons sunflower seeds', '1 tablespoon olive oil', '1 tablespoon lemon juice', 'Salt and black pepper'],
    steps: ['Dry roast the seeds on a low flame for 3 to 4 minutes, stirring often. Let them cool.', 'Whisk the olive oil, lemon juice, salt and pepper.', 'Toss the vegetables with the dressing and scatter the seeds on top just before serving.'],
    productSlug: 'pumpkin-seeds',
    productName: 'Pumpkin Seeds',
  },
  {
    slug: 'berry-seed-yogurt-bowl',
    name: 'Berry & Seed Yogurt Bowl',
    label: 'Yogurt',
    image: ASSETS.recipes.yogurt,
    time: '5 min + soaking',
    serves: 'Serves 1',
    intro: 'Creamy curd, juicy berries and two kinds of seeds. No cooking needed.',
    ingredients: ['1 cup thick curd or Greek yogurt', '1 teaspoon chia seeds', '1/2 cup berries or any seasonal fruit', '1 tablespoon pumpkin seeds', '1 teaspoon honey, optional'],
    steps: ['Stir the chia seeds into the curd and rest it in the fridge for 20 to 30 minutes.', 'Top with the fruit and pumpkin seeds.', 'Drizzle with honey and serve cold.'],
    productSlug: 'chia-seeds',
    productName: 'Chia Seeds',
  },
  {
    slug: 'creamy-seed-oatmeal',
    name: 'Creamy Seed Oatmeal',
    label: 'Oatmeals',
    image: ASSETS.recipes.oatmeal,
    time: '10 min',
    serves: 'Serves 1',
    intro: 'A warm bowl of oats finished with a crunchy seed topping.',
    ingredients: ['1/2 cup rolled oats', '1 cup milk or plant milk', '1 pinch cinnamon', '1 tablespoon sunflower seeds', '1 tablespoon pumpkin seeds', '1 teaspoon jaggery powder or honey'],
    steps: ['Simmer the oats, milk and cinnamon on a low flame for 5 to 6 minutes, stirring until creamy.', 'Take it off the heat and sweeten to taste.', 'Top with the seeds and eat warm.'],
    productSlug: 'sunflower-seeds',
    productName: 'Sunflower Seeds',
  },
]

export type BlogPost = {
  slug: string
  title: string
  excerpt: string
  image: string
  readTime: string
  sections: { heading: string; paragraphs: string[] }[]
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'easy-ways-to-eat-seeds-every-day',
    title: '7 Easy Ways to Eat More Seeds Every Day',
    excerpt: 'Small additions to food you already make, from poha to buttermilk.',
    image: ASSETS.about,
    readTime: '3 min read',
    sections: [
      { heading: 'Start with food you already eat', paragraphs: ['You do not need new recipes to eat more seeds. A spoonful on a dish you already make is the easiest way to begin.'] },
      { heading: 'Seven simple ideas', paragraphs: ['1. Sprinkle sunflower seeds over poha or upma.', '2. Add pumpkin seeds to a salad or fruit bowl.', '3. Stir soaked chia into buttermilk, lemonade or coconut water.', '4. Mix seeds into roti, paratha or bread dough.', '5. Top a bowl of curd with fruit and seeds.', '6. Add roasted seeds to homemade laddoos or chikki.', '7. Keep a small jar of roasted seeds at your desk for snacking.'] },
      { heading: 'How much is enough?', paragraphs: ['One to two tablespoons a day is a common serving. Seeds are rich in fibre and energy, so build up slowly and drink enough water. If you have an allergy or a medical condition, check with your doctor first.'] },
    ],
  },
  {
    slug: 'how-to-soak-chia-seeds',
    title: 'How to Soak Chia Seeds the Right Way',
    excerpt: 'The simple ratio, how long to wait, and how to avoid clumps.',
    image: ASSETS.recipes.yogurt,
    readTime: '2 min read',
    sections: [
      { heading: 'The basic ratio', paragraphs: ['Use about 1 tablespoon of chia seeds for every 10 tablespoons of liquid to make a loose gel. For a thick pudding, use 3 tablespoons of seeds in 1 cup of milk.'] },
      { heading: 'How long to soak', paragraphs: ['Twenty to thirty minutes is enough for drinks and smoothies. For pudding, leave it in the fridge for a few hours or overnight.'] },
      { heading: 'Avoiding clumps', paragraphs: ['Stir well when you add the seeds, wait five minutes and stir again. Store the soaked chia in a covered jar in the fridge and use it within a few days.'] },
    ],
  },
  {
    slug: 'how-to-store-and-roast-seeds',
    title: 'How to Store and Roast Seeds at Home',
    excerpt: 'Keep them fresh for longer and get an even, golden crunch.',
    image: ASSETS.recipes.salad,
    readTime: '2 min read',
    sections: [
      { heading: 'Storing', paragraphs: ['Seeds contain natural oils, so heat, light and moisture make them go stale faster. Keep them in an airtight jar in a cool, dark cupboard. In hot or humid weather, the fridge works well.'] },
      { heading: 'Roasting on the stove', paragraphs: ['Warm a heavy pan on a low flame and add a single layer of pumpkin or sunflower seeds. Stir constantly for 3 to 5 minutes until they smell nutty. Move them to a plate straight away so they do not keep cooking.'] },
      { heading: 'Add flavour', paragraphs: ['While the seeds are warm, toss them with a few drops of oil, salt and a pinch of chilli or chaat masala. Cool fully before closing the jar.'] },
    ],
  },
]
