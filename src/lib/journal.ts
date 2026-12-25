import { cache } from 'react'
import { BLOG_POSTS, RECIPES } from '@/constants/journal'
import { withDraftRows } from '@/lib/preview'
import { createAdminClient } from '@/lib/supabase/admin'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import type { BlogPostRow, RecipeRow } from '@/lib/journalTypes'

async function loadRows<T extends { id: string; is_active: boolean }>(table: 'recipes' | 'blog_posts', builtIn: T[]): Promise<T[]> {
  if (!isSupabaseConfigured) return builtIn
  const { data, error } = await createAdminClient().from(table).select('*').order('display_order').order('created_at')
  if (error) {
    console.error(`Could not read ${table}:`, error.message)
    return []
  }
  return withDraftRows(table, data as T[])
}

/** Visible recipes in the admin's order. */
export const getRecipes = cache(async () => (await loadRows<RecipeRow>('recipes', RECIPES)).filter((recipe) => recipe.is_active))

export const getBlogPosts = cache(async () => (await loadRows<BlogPostRow>('blog_posts', BLOG_POSTS)).filter((post) => post.is_active))

/** Name of the product a recipe links to, or null when it is no longer sold. */
export async function getProductName(slug: string | null): Promise<string | null> {
  if (!slug || !isSupabaseConfigured) return null
  const { data } = await createAdminClient().from('products').select('name').eq('slug', slug).eq('is_active', true).maybeSingle()
  return data?.name ?? null
}
