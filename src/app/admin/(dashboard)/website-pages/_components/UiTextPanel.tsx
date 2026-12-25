'use client'

import { useState } from 'react'
import { UI_TEXT_GROUPS } from '@/constants/uiTexts'
import type { UiText } from '@/lib/uiText'

const inputClass =
  'w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 transition-all focus:border-leaf focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf/20'

/** Every small text of the website. Only the changed ones are stored; an empty box goes back to the original. */
export function UiTextPanel({
  value,
  onChange,
  group,
  onGroupChange,
}: {
  value: UiText
  onChange: (next: UiText) => void
  group: number
  onGroupChange: (next: number) => void
}) {
  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  const texts = search
    ? [...new Set(UI_TEXT_GROUPS.flatMap((g) => g.texts))].filter((text) => `${text} ${value[text] ?? ''}`.toLowerCase().includes(search))
    : UI_TEXT_GROUPS[group].texts

  const update = (original: string, text: string) => {
    const next = { ...value }
    if (text === '' || text === original) delete next[original]
    else next[original] = text
    onChange(next)
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2">
        <label className="text-xs font-bold text-stone-700">
          Page
          <select value={group} onChange={(e) => onGroupChange(Number(e.target.value))} className={`${inputClass} mt-1 font-normal`}>
            {UI_TEXT_GROUPS.map((g, i) => (
              <option key={g.label} value={i}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-bold text-stone-700">
          Search in all pages
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Add to Cart" className={`${inputClass} mt-1 font-normal`} />
        </label>
      </div>
      <p className="text-xs text-stone-500">Leave a box empty to use the original text. The same text is changed everywhere it is used.</p>

      <ul className="space-y-3">
        {texts.map((original) => (
          <li key={original}>
            <label className="block text-xs text-stone-600">
              {original}
              <input
                type="text"
                maxLength={500}
                value={value[original] ?? ''}
                placeholder={original}
                onChange={(e) => update(original, e.target.value)}
                className={`${inputClass} mt-1 ${value[original] ? 'border-leaf' : ''}`}
              />
            </label>
          </li>
        ))}
      </ul>
      {texts.length === 0 && <p className="py-6 text-center text-sm text-stone-500">No text found.</p>}
    </div>
  )
}
