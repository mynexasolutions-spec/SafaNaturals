import { createAdminClient } from '@/lib/supabase/admin'
import type { Metadata } from 'next'
import ProductForm from '../_components/ProductForm'

export const metadata: Metadata = {
  title: 'New Product',
}

export const dynamic = 'force-dynamic'

const DEFAULT_CATEGORIES = [
  { name: 'Pumpkin Seeds', slug: 'pumpkin-seeds', description: 'Raw, green and crunchy shelled pumpkin seeds.' },
  { name: 'Chia Seeds', slug: 'chia-seeds', description: 'Tiny seeds that soak up liquid and add fibre to any meal.' },
  { name: 'Sunflower Seeds', slug: 'sunflower-seeds', description: 'Mild, nutty shelled sunflower seeds.' },
  { name: 'Other Seeds', slug: 'other-seeds', description: 'More wholesome edible seeds and mixes.' },
]

export default async function NewProductPage() {
  const supabase = createAdminClient()

  let { data: categories } = await supabase
    .from('categories')
    .select('*')
    .not('slug', 'like', '__system_%')
    .eq('is_active', true)
    .order('name')

  // Auto-seed standard seed categories if the database categories table is currently empty
  if (!categories || categories.length === 0) {
    try {
      const { data: inserted } = await supabase
        .from('categories')
        .insert(DEFAULT_CATEGORIES.map(c => ({ ...c, is_active: true })))
        .select('*')
      if (inserted && inserted.length > 0) {
        categories = inserted
      }
    } catch {
      // Ignore if already seeded
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">New Product</h1>
        <p className="text-stone-500 text-sm mt-0.5">
          Add a new product to your catalog
        </p>
      </div>
      <ProductForm categories={categories || []} />
    </div>
  )
}
