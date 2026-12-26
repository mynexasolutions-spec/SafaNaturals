import { requireAdmin } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'
import { inProductOrder } from '@/lib/productOrder'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import type { Metadata } from 'next'
import ProductsList, { type ProductWithCategory } from './_components/ProductsList'

export const metadata: Metadata = {
  title: 'Products',
}

export const dynamic = 'force-dynamic'

export default async function ProductsPage() {
  await requireAdmin()
  const supabase = createAdminClient()

  const { data: products } = await inProductOrder((column) =>
    supabase
      .from('products')
      .select('*, categories(name), product_variants(price, stock_quantity, is_active)')
      .order(column)
      .order('name')
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900">Products</h1>
          <p className="text-stone-500 text-xs sm:text-sm mt-0.5">
            Manage your product catalog
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-leaf to-leaf text-white text-sm font-semibold rounded-xl shadow-md shadow-leaf/20 hover:shadow-lg hover:from-leaf hover:to-forest transition-all duration-200 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </Link>
      </div>

      <ProductsList products={(products ?? []) as ProductWithCategory[]} />
    </div>
  )
}
