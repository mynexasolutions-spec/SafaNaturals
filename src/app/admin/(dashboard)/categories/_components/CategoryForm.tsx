'use client'

import { useState, useActionState } from 'react'
import { createCategory, updateCategory, type ActionResult } from '@/actions/categories'
import Link from 'next/link'
import Image from 'next/image'
import { Save, Image as ImageIcon, Loader2, X } from 'lucide-react'
import { ImageKitUpload } from '@/components/admin/ImageKitUpload'
import { usePreviewDraft } from '@/components/admin/LivePreview'
import type { Category } from '@/types/database'

interface CategoryFormProps {
  category?: Category
}

export default function CategoryForm({ category }: CategoryFormProps) {
  const isEditing = !!category
  const action = isEditing ? updateCategory : createCategory

  const [imageUrl, setImageUrl] = useState<string | null>(category?.image_url || null)

  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    action,
    {}
  )

  // What is in the form right now: feeds the preview, and refills the form when saving fails
  const [fields, setFields] = useState({
    name: category?.name ?? '',
    description: category?.description ?? '',
    badge_text: category?.badge_text ?? '',
    display_order: String(category?.display_order ?? 0),
    is_active: category?.is_active ?? true,
  })
  const readFields = (event: React.FormEvent<HTMLFormElement>) => {
    const data = new FormData(event.currentTarget)
    const text = (key: string) => String(data.get(key) ?? '')
    setFields({
      name: text('name'),
      description: text('description'),
      badge_text: text('badge_text'),
      display_order: text('display_order'),
      is_active: data.get('is_active') === 'on',
    })
  }

  usePreviewDraft({
    rows: {
      categories: [
        {
          ...fields,
          id: category?.id ?? 'preview',
          slug: category?.slug ?? 'preview',
          name: fields.name || 'New category',
          image_url: imageUrl,
          display_order: Number(fields.display_order) || 0,
        },
      ],
    },
  })

  return (
    <form action={formAction} onChange={readFields} className="space-y-6">
      {/* Hidden ID for edit */}
      {isEditing && <input type="hidden" name="id" value={category.id} />}

      {/* Error */}
      {state.error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {state.error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-stone-200/80 p-6 space-y-5">
        {/* Name */}
        <div>
          <label
            htmlFor="category-name"
            className="block text-sm font-medium text-stone-700 mb-1.5"
          >
            Category Name <span className="text-red-500">*</span>
          </label>
          <input
            id="category-name"
            name="name"
            type="text"
            required
            maxLength={100}
            defaultValue={fields.name}
            placeholder="e.g. Pumpkin Seeds"
            className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-leaf/40 focus:border-leaf transition-all duration-200"
          />
          <p className="text-xs text-stone-400 mt-1.5">
            The page address is made from the name once and stays the same when you rename it.
          </p>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="category-description"
            className="block text-sm font-medium text-stone-700 mb-1.5"
          >
            Description
          </label>
          <textarea
            id="category-description"
            name="description"
            rows={3}
            maxLength={1000}
            defaultValue={fields.description}
            placeholder="Optional description for this category"
            className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-leaf/40 focus:border-leaf transition-all duration-200 resize-none"
          />
        </div>

        {/* Tag shown next to the name in the storefront menu */}
        <div>
          <label
            htmlFor="category-badge"
            className="block text-sm font-medium text-stone-700 mb-1.5"
          >
            Tag (Optional)
          </label>
          <input
            id="category-badge"
            name="badge_text"
            type="text"
            maxLength={24}
            defaultValue={fields.badge_text}
            placeholder="e.g. 100% Pure, Royal Recipes, New"
            className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-leaf/40 focus:border-leaf transition-all duration-200"
          />
          <p className="mt-1.5 text-xs text-stone-500">
            Small label shown next to the category name in the website menu. Leave empty for no tag.
          </p>
        </div>

        {/* Position */}
        <div>
          <label htmlFor="category-order" className="block text-sm font-medium text-stone-700 mb-1.5">
            Position
          </label>
          <input
            id="category-order"
            name="display_order"
            type="number"
            min={0}
            max={999}
            step={1}
            defaultValue={fields.display_order}
            className="w-32 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-leaf/40 focus:border-leaf transition-all duration-200"
          />
          <p className="mt-1.5 text-xs text-stone-500">Smaller numbers are shown first on the website.</p>
        </div>

        {/* Category Image */}
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1.5">
            Category Image (Optional)
          </label>
          <input type="hidden" name="image_url" value={imageUrl || ''} />
          
          {imageUrl ? (
            <div className="relative w-full max-w-sm aspect-video rounded-xl border border-stone-200 overflow-hidden bg-stone-100">
              <Image 
                src={imageUrl} 
                alt="Category Image Preview" 
                fill 
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => setImageUrl(null)}
                className="absolute top-2 right-2 p-1.5 bg-white/90 hover:bg-white text-stone-700 hover:text-red-600 rounded-lg shadow-sm backdrop-blur-sm transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <ImageKitUpload
              folder="/categories"
              multiple={false}
              onSuccess={(result) => {
                setImageUrl(result.url)
              }}
            >
              {({ open, isUploading: uploading }) => (
                <button
                  type="button"
                  onClick={open}
                  disabled={uploading || pending}
                  className="w-full max-w-sm aspect-video flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 text-stone-500 hover:bg-stone-100 hover:border-leaf hover:text-gold-text transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {uploading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-gold-text" />
                  ) : (
                    <ImageIcon className="w-6 h-6" />
                  )}
                  <span className="text-sm font-medium">Click to upload an image</span>
                </button>
              )}
            </ImageKitUpload>
          )}
        </div>

        {/* Active Status */}
        <div className="flex items-center gap-3">
          <input
            id="category-active"
            name="is_active"
            type="checkbox"
            defaultChecked={fields.is_active}
            className="w-4 h-4 rounded border-stone-300 text-gold-text focus:ring-leaf"
          />
          <label
            htmlFor="category-active"
            className="text-sm font-medium text-stone-700"
          >
            Active — visible to customers
          </label>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/categories"
          className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-700 transition-colors"
        >
          Back to Categories
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-leaf to-leaf text-white text-sm font-semibold rounded-xl shadow-md shadow-leaf/20 hover:shadow-lg hover:from-leaf hover:to-forest focus:outline-none focus:ring-2 focus:ring-leaf/40 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200"
        >
          {pending ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {isEditing ? 'Update Category' : 'Create Category'}
        </button>
      </div>
    </form>
  )
}
