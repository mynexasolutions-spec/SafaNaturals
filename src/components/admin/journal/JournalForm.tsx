'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { saveJournalEntry } from '@/actions/admin/journal'
import type { HeroLinkOption } from '@/actions/admin/hero'
import { Node } from '@/app/admin/(dashboard)/home-customization/_components/FormFields'
import { LivePreview, usePreviewDraft } from '@/components/admin/LivePreview'
import { ASSETS } from '@/constants/assets'
import { JOURNAL, type JournalTable } from '@/lib/journalTypes'

const PREVIEW_SLUG = 'new-entry-preview'

function DraftRow({ table, row }: { table: JournalTable; row: Record<string, unknown> }) {
  usePreviewDraft({ rows: { [table]: [row] } })
  return null
}

/** Create or edit a recipe or blog article. */
export function JournalForm({
  table,
  entry,
  products = [],
}: {
  table: JournalTable
  entry?: Record<string, unknown> & { id: string; slug: string }
  products?: HeroLinkOption[]
}) {
  const { template, titleKey, item, sitePath, adminPath } = JOURNAL[table]
  const { product_slug: _productSlug, ...formTemplate } = template as typeof template & { product_slug?: string }
  const router = useRouter()
  const [value, setValue] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(Object.entries(template).map(([key, blank]) => [key, entry?.[key] ?? blank]))
  )
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  const change = (next: Record<string, unknown>) => {
    setValue((current) => ({ ...current, ...next }))
    setMessage(null)
  }

  const save = () =>
    startTransition(async () => {
      const result = await saveJournalEntry(table, entry?.id ?? null, value)
      if (!result.success) setMessage({ ok: false, text: result.error ?? 'Could not be saved.' })
      else if (entry) setMessage({ ok: true, text: 'Saved. The change is live on the website.' })
      else router.push(adminPath)
    })

  const slug = entry?.slug ?? PREVIEW_SLUG

  return (
    <LivePreview path={`${sitePath}/${slug}`}>
      <DraftRow
        table={table}
        row={{
          ...value,
          id: entry?.id ?? 'preview',
          slug,
          [titleKey]: value[titleKey] || `Your ${item}`,
          image: value.image || ASSETS.icon,
          is_active: true,
          display_order: 0,
        }}
      />
      <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="space-y-5 p-4 sm:p-6">
          <Node nodeKey={table} value={value} template={formTemplate} onChange={change} ctx={{ section: table, linkOptions: { pages: [], categories: [], products: [] } }} />

          {'product_slug' in value && (
            <label className="block text-xs font-bold text-stone-700">
              Product behind the shop button
              <select
                value={(value.product_slug as string | null) ?? ''}
                onChange={(e) => change({ product_slug: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-normal text-stone-900 focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20"
              >
                <option value="">All products (shop page)</option>
                {products.map((product) => (
                  <option key={product.href} value={product.href.replace('/product/', '')}>
                    {product.label.replace('Product: ', '')}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-stone-100 bg-white/95 p-4 backdrop-blur sm:px-6">
          <Link href={adminPath} className="inline-flex min-h-11 items-center text-sm font-semibold text-stone-500 hover:text-stone-800">
            Back to the list
          </Link>
          {message && <p className={`text-sm font-medium ${message.ok ? 'text-emerald-600' : 'text-red-600'}`}>{message.text}</p>}
          <button
            type="button"
            onClick={save}
            disabled={isPending}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-stone-900 px-6 text-sm font-bold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {entry ? 'Save changes' : `Add ${item}`}
          </button>
        </div>
      </div>
    </LivePreview>
  )
}
