export type RecipeRow = {
  id: string
  slug: string
  name: string
  image: string
  time: string
  serves: string
  intro: string
  /** One per line */
  ingredients: string
  /** One per line */
  steps: string
  product_slug: string | null
  is_active: boolean
  display_order: number
}

export type BlogPostRow = {
  id: string
  slug: string
  title: string
  image: string
  excerpt: string
  read_time: string
  sections: { heading: string; body: string }[]
  is_active: boolean
  display_order: number
}

export type JournalTable = 'recipes' | 'blog_posts'

/** The admin forms of recipes and articles are generated from these shapes, and saved data is checked against them. */
export const JOURNAL = {
  recipes: {
    item: 'recipe',
    titleKey: 'name',
    sitePath: '/recipes',
    adminPath: '/admin/recipes',
    template: { name: '', image: '', time: '', serves: '', intro: '', ingredients: '', steps: '', product_slug: '', is_active: true },
  },
  blog_posts: {
    item: 'article',
    titleKey: 'title',
    sitePath: '/blog',
    adminPath: '/admin/blog',
    template: { title: '', image: '', read_time: '', excerpt: '', sections: [{ heading: '', body: '' }], is_active: true },
  },
} as const
