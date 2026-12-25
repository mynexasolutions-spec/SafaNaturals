import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Plus } from 'lucide-react'
import { getHeroLinkOptions } from '@/actions/admin/hero'
import { requireAdmin } from '@/lib/adminAuth'
import { JOURNAL, type JournalTable } from '@/lib/journalTypes'
import { createAdminClient } from '@/lib/supabase/admin'
import { JournalForm } from './JournalForm'
import { JournalList } from './JournalList'

const TEXT: Record<JournalTable, { heading: string; intro: string }> = {
  recipes: { heading: 'Recipes', intro: 'Recipes shown on the recipes page, in this order.' },
  blog_posts: { heading: 'Blog', intro: 'Articles shown on the blog page, in this order.' },
}

function Heading({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{title}</h1>
        <p className="mt-1 text-sm text-stone-500">{text}</p>
      </div>
      {children}
    </div>
  )
}

/** Admin list of recipes or blog articles. */
export async function JournalListPage({ table }: { table: JournalTable }) {
  await requireAdmin()
  const { item, titleKey, adminPath } = JOURNAL[table]
  const { data, error } = await createAdminClient().from(table).select('*').order('display_order').order('created_at')
  if (error) throw new Error(error.message)

  return (
    <div className="space-y-6">
      <Heading title={TEXT[table].heading} text={TEXT[table].intro}>
        <Link href={`${adminPath}/new`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-leaf px-5 text-sm font-semibold text-white hover:bg-forest">
          <Plus className="h-4 w-4" />
          Add {item}
        </Link>
      </Heading>
      <JournalList
        table={table}
        items={data.map((row) => ({
          id: row.id,
          slug: row.slug,
          title: row[titleKey],
          detail: table === 'recipes' ? [row.time, row.serves].filter(Boolean).join(' · ') : row.read_time,
          image: row.image,
          is_active: row.is_active,
        }))}
      />
    </div>
  )
}

/** Admin form of one recipe or blog article; without an id it creates a new one. */
export async function JournalFormPage({ table, id }: { table: JournalTable; id?: string }) {
  await requireAdmin()
  const [entry, links] = await Promise.all([
    id ? createAdminClient().from(table).select('*').eq('id', id).maybeSingle() : null,
    table === 'recipes' ? getHeroLinkOptions() : null,
  ])
  if (id && !entry?.data) notFound()
  const { item, titleKey } = JOURNAL[table]

  return (
    <div className="space-y-6">
      <Heading title={id ? `Edit ${item}` : `New ${item}`} text={entry?.data?.[titleKey] ?? 'Fill in the form and watch the page on the right.'} />
      <JournalForm table={table} entry={entry?.data ?? undefined} products={links?.products} />
    </div>
  )
}
