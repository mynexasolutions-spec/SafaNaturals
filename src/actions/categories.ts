'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { saveListOrder } from '@/lib/saveListOrder'
import { slugify } from '@/lib/slugify'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export type ActionResult = {
  error?: string
  success?: boolean
}

async function getAdminDb() {
  const authorized = await isAdminAuthenticated()
  return authorized ? createAdminClient() : null
}

/** The fields shared by the create and the edit form */
function readRow(formData: FormData) {
  const text = (key: string) => ((formData.get(key) as string) || '').trim()
  return {
    name: text('name').slice(0, 100),
    description: text('description') || null,
    image_url: text('image_url') || null,
    badge_text: text('badge_text').slice(0, 24) || null,
    is_active: formData.get('is_active') === 'on',
  }
}

export async function createCategory(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await getAdminDb()
  if (!supabase) return { error: UNAUTHORIZED_ERROR }

  const row = readRow(formData)
  if (!row.name) return { error: 'Category name is required' }

  // A new category goes to the end; its place is changed in the admin list
  const { data: last } = await supabase
    .from('categories')
    .select('display_order')
    .order('display_order', { ascending: false })
    .limit(1)
    .maybeSingle()
  const display_order = (last?.display_order ?? -1) + 1

  const { error } = await supabase.from('categories').insert({ ...row, display_order, slug: slugify(row.name, 'category') })

  if (error) {
    if (error.code === '23505') {
      return { error: 'A category with this name already exists' }
    }
    return { error: error.message }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/shop')
  revalidatePath('/', 'layout')
  redirect('/admin/categories')
}

export async function updateCategory(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await getAdminDb()
  if (!supabase) return { error: UNAUTHORIZED_ERROR }

  const id = formData.get('id') as string
  const row = readRow(formData)
  if (!id || !row.name) return { error: 'Category ID and name are required' }

  // The slug never changes, so links in the menu, on other sites and in Google keep working
  const { error } = await supabase.from('categories').update(row).eq('id', id)

  if (error) {
    if (error.code === '23505') {
      return { error: 'A category with this name already exists' }
    }
    return { error: error.message }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/shop')
  revalidatePath('/', 'layout')
  redirect('/admin/categories')
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const supabase = await getAdminDb()
  if (!supabase) return { error: UNAUTHORIZED_ERROR }

  const { error } = await supabase.from('categories').delete().eq('id', id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/shop')
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function toggleCategoryStatus(
  id: string,
  isActive: boolean
): Promise<ActionResult> {
  const supabase = await getAdminDb()
  if (!supabase) return { error: UNAUTHORIZED_ERROR }

  const { error } = await supabase
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/shop')
  revalidatePath('/', 'layout')
  return { success: true }
}

/** Saves the order set in the admin list; the website shows the same order */
export async function reorderCategories(ids: string[]): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) return { error: UNAUTHORIZED_ERROR }
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string')) return { error: 'Invalid order' }

  const error = await saveListOrder('categories', ids)
  if (error) return { error }

  revalidatePath('/admin/categories')
  revalidatePath('/shop')
  revalidatePath('/', 'layout')
  return { success: true }
}
