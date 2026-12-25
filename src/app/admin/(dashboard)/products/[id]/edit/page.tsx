import { requireAdmin } from '@/lib/adminAuth'
import { createAdminClient } from '@/lib/supabase/admin'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { LivePreview } from '@/components/admin/LivePreview'
import { NEW_PRODUCT_SLUG } from '@/lib/previewShared'
import ProductForm from '../../_components/ProductForm'
import ProductInfoEditor from '../../_components/ProductInfoEditor'
import ProductFaqEditor from '../../_components/ProductFaqEditor'
import { ProductVariantsEditor } from '../../_components/ProductVariantsEditor'

export const metadata: Metadata = {
  title: 'Edit Product',
}

export const dynamic = 'force-dynamic'

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin()
  const { id } = await params
  const supabase = createAdminClient()

  const [productRes, categoriesRes, infoRes, faqRes, variantsRes, imagesRes] = await Promise.all([
    supabase.from('products').select('*').eq('id', id).single(),
    supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('product_information')
      .select('*')
      .eq('product_id', id)
      .order('display_order'),
    supabase
      .from('product_faqs')
      .select('*')
      .eq('product_id', id)
      .order('display_order'),
    supabase
      .from('product_variants')
      .select('*')
      .eq('product_id', id)
      .order('created_at'),
    supabase
      .from('product_images')
      .select('*')
      .eq('product_id', id)
      .order('sort_order'),
  ])

  if (!productRes.data) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Edit Product</h1>
        <p className="text-stone-500 text-sm mt-0.5">
          Update &quot;{productRes.data.name}&quot;
        </p>
      </div>

      {/* A hidden product has no page on the website, so it is previewed at the address for new products */}
      <LivePreview
        path={`/product/${productRes.data.is_active ? productRes.data.slug : NEW_PRODUCT_SLUG}`}
        version={JSON.stringify(variantsRes.data)}
      >
      <div className="space-y-6">
      <ProductForm
        product={productRes.data}
        categories={categoriesRes.data || []}
        initialGalleryImages={imagesRes.data?.map(img => img.image_url) || []}
      />

      {/* Additional Info & FAQs only shown when editing */}
      <ProductInfoEditor
        productId={id}
        initialItems={infoRes.data || []}
      />

      <div className="bg-white p-4 sm:p-6 shadow-sm ring-1 ring-gray-900/5 rounded-xl">
        <ProductVariantsEditor
          productId={id}
          variants={variantsRes.data || []}
        />
      </div>

      <ProductFaqEditor
        productId={id}
        initialItems={faqRes.data || []}
        initialUseGlobal={productRes.data.use_global_faqs}
      />
      </div>
      </LivePreview>
    </div>
  )
}
