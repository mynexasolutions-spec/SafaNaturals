'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ExternalLink, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { deleteJournalEntry, moveJournalEntry, setJournalEntryActive } from '@/actions/admin/journal'
import { JOURNAL, type JournalTable } from '@/lib/journalTypes'

export type JournalListItem = { id: string; slug: string; title: string; detail: string; image: string; is_active: boolean }

const control =
  'inline-flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-bold text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 disabled:cursor-default disabled:opacity-30'

/** Recipes or blog articles in website order. */
export function JournalList({ table, items }: { table: JournalTable; items: JournalListItem[] }) {
  const { item: noun, sitePath, adminPath } = JOURNAL[table]
  const router = useRouter()
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  const run = (action: () => Promise<{ success: boolean; error?: string }>) =>
    startTransition(async () => {
      const result = await action()
      setError(result.success ? '' : (result.error ?? 'Something went wrong.'))
      router.refresh()
    })

  if (items.length === 0) {
    return <p className="rounded-2xl border border-dashed border-stone-300 bg-white py-14 text-center text-sm text-stone-500">No {noun}s yet.</p>
  }

  return (
    <div className="space-y-3">
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <ul className="space-y-3">
        {items.map((entry, index) => (
          <li
            key={entry.id}
            className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-stone-200 p-3 sm:flex-nowrap ${entry.is_active ? 'bg-white' : 'bg-stone-50'}`}
          >
            <Image src={entry.image} alt="" width={128} height={128} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1 basis-48">
              <p className="line-clamp-2 font-bold text-stone-900">{entry.title}</p>
              <p className="text-sm text-stone-500">
                {entry.detail}
                {!entry.is_active && <span className="font-semibold text-amber-700"> · Hidden</span>}
              </p>
            </div>
            <div className="flex flex-wrap items-center">
              <button type="button" className={control} disabled={isPending || index === 0} onClick={() => run(() => moveJournalEntry(table, entry.id, -1))}>
                Up
              </button>
              <button type="button" className={control} disabled={isPending || index === items.length - 1} onClick={() => run(() => moveJournalEntry(table, entry.id, 1))}>
                Down
              </button>
              <button
                type="button"
                className={control}
                disabled={isPending}
                aria-label={entry.is_active ? `Hide ${entry.title}` : `Show ${entry.title}`}
                onClick={() => run(() => setJournalEntryActive(table, entry.id, !entry.is_active))}
              >
                {entry.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
              {entry.is_active && (
                <a href={`${sitePath}/${entry.slug}`} target="_blank" rel="noreferrer" className={control} aria-label={`Open ${entry.title} on the website`}>
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <Link href={`${adminPath}/${entry.id}`} className={control} aria-label={`Edit ${entry.title}`}>
                <Pencil className="h-4 w-4" />
              </Link>
              <button
                type="button"
                className={`${control} hover:!bg-red-50 hover:!text-red-600`}
                disabled={isPending}
                aria-label={`Delete ${entry.title}`}
                onClick={() => {
                  if (confirm(`Delete “${entry.title}”? This cannot be undone.`)) run(() => deleteJournalEntry(table, entry.id))
                }}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
