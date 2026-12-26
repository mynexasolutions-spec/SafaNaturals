'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

/** Keeps an admin list in its website order. A move shows at once and is saved in the background. */
export function useListOrder<T extends { id: string }>(
  items: T[],
  save: (ids: string[]) => Promise<{ success?: boolean; error?: string }>
) {
  const router = useRouter()
  const [ids, setIds] = useState<string[] | null>(null)
  const [saving, startSaving] = useTransition()
  const [message, setMessage] = useState('')

  const ordered = useMemo(() => {
    if (!ids) return items
    const position = new Map(ids.map((id, i) => [id, i]))
    return [...items].sort((a, b) => (position.get(a.id) ?? ids.length) - (position.get(b.id) ?? ids.length))
  }, [items, ids])

  const move = (id: string, to: number) => {
    const next = ordered.map((item) => item.id)
    const from = next.indexOf(id)
    if (from === -1 || to < 0 || to >= next.length || to === from) return
    next.splice(to, 0, next.splice(from, 1)[0])
    setIds(next)
    setMessage('')
    startSaving(async () => {
      const result = await save(next).catch(() => ({ success: false, error: undefined }))
      if (result.success) {
        setMessage('Order saved')
      } else {
        setIds(null)
        setMessage('')
        alert(result.error || 'The order could not be saved. Please try again.')
        router.refresh()
      }
    })
  }

  return { ordered, move, message: saving ? 'Saving order…' : message }
}

/** Up, Down and a position number for one row */
export function OrderControls({
  name,
  index,
  total,
  onMove,
}: {
  name: string
  index: number
  total: number
  onMove: (to: number) => void
}) {
  const step = (label: string, to: number) => {
    const blocked = to < 0 || to >= total
    return (
      <button
        type="button"
        // Not `disabled`: that would drop the keyboard focus when the row reaches the end of the list
        aria-disabled={blocked}
        aria-label={`Move ${name} ${label.toLowerCase()}`}
        onClick={(event) => {
          if (blocked) return
          const button = event.currentTarget
          onMove(to)
          // The row changes place in the page, which takes the focus away from the button
          setTimeout(() => button.focus({ preventScroll: true }))
        }}
        className={`min-h-11 min-w-12 rounded-lg border border-stone-200 px-2.5 text-xs font-semibold transition-colors ${
          blocked ? 'cursor-default text-stone-300' : 'cursor-pointer text-stone-700 hover:bg-gold-soft hover:text-gold-text'
        }`}
      >
        {label}
      </button>
    )
  }

  return (
    <div className="flex items-center gap-1.5">
      {step('Up', index - 1)}
      <select
        value={index}
        onChange={(event) => onMove(Number(event.target.value))}
        aria-label={`Position of ${name}`}
        className="min-h-11 rounded-lg border border-stone-200 bg-white px-2 text-sm font-semibold text-stone-800 focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/30"
      >
        {Array.from({ length: total }, (_, i) => (
          <option key={i} value={i}>
            {i + 1}
          </option>
        ))}
      </select>
      {step('Down', index + 1)}
    </div>
  )
}

/** Says what the order does, or how to get back to the view where it can be changed */
export function OrderNote({ active, message, onShow }: { active: boolean; message: string; onShow: () => void }) {
  return (
    <p className="text-xs text-stone-500">
      {active ? (
        <>This is the order on the website. Use Up, Down or the number to change it.</>
      ) : (
        <button
          type="button"
          onClick={onShow}
          className="min-h-11 cursor-pointer font-semibold text-gold-text underline underline-offset-2"
        >
          Show the full list in website order to change it
        </button>
      )}
      <span role="status" className="ml-2 font-semibold text-emerald-700">
        {message}
      </span>
    </p>
  )
}
