'use client'

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Loader2, Maximize2, Minimize2 } from 'lucide-react'
import type { PreviewDraft } from '@/lib/preview'
import { PREVIEW_PARAM, PREVIEW_READY, PREVIEW_REFRESH } from '@/lib/previewShared'

/** The website is always drawn at laptop size and scaled down to fit the panel. */
const LAPTOP = { width: 1440, height: 900 }
const TYPING_PAUSE = 400

type Report = (key: string, draft: string | null) => void
const PreviewContext = createContext<Report | null>(null)

/** Shows unsaved values in the nearest <LivePreview>. Every form on the page can add its own part. */
export function usePreviewDraft(draft: PreviewDraft | null) {
  const report = useContext(PreviewContext)
  const key = useId()
  const json = draft ? JSON.stringify(draft) : null

  useEffect(() => report?.(key, json), [report, key, json])
  useEffect(() => () => report?.(key, null), [report, key])
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** Parts about the same section or the same row are combined. */
function mergeDrafts(parts: PreviewDraft[]): PreviewDraft {
  const content: Record<string, unknown> = {}
  const rows: Record<string, Record<string, unknown>[]> = {}
  for (const part of parts) {
    for (const [key, value] of Object.entries(part.content ?? {})) {
      const current = content[key]
      content[key] = isRecord(current) && isRecord(value) ? { ...current, ...value } : value
    }
    for (const [table, list] of Object.entries(part.rows ?? {})) {
      const target = (rows[table] ??= [])
      for (const row of list) {
        const index = target.findIndex((existing) => existing.id === row.id)
        if (index === -1) target.push(row)
        else target[index] = { ...target[index], ...row }
      }
    }
  }
  return { content, rows }
}

type Props = {
  /** Website page to show */
  path: string
  /** Element on that page to scroll to */
  anchor?: string
  /** Changes when something was saved outside the draft (deleted, reordered…), so the preview is redrawn */
  version?: string
  children: React.ReactNode
}

/** A form with the real website page beside it (below it on small screens), updated while the admin types. */
export function LivePreview({ path, anchor = '', version = '', children }: Props) {
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [previewId] = useState(() => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`)
  const [stored, setStored] = useState(false)
  const [readyPath, setReadyPath] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [enlarged, setEnlarged] = useState(false)
  const [scale, setScale] = useState(0)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const queue = useRef({ sending: false, next: null as string | null })

  const report = useCallback<Report>((key, draft) => {
    setDrafts((current) => {
      if ((current[key] ?? null) === draft) return current
      const next = { ...current }
      if (draft === null) delete next[key]
      else next[key] = draft
      return next
    })
  }, [])

  const body = useMemo(
    () => JSON.stringify({ id: previewId, draft: mergeDrafts(Object.values(drafts).map((json) => JSON.parse(json))) }),
    [drafts, previewId]
  )

  const tell = useCallback((message: { refresh?: boolean; anchor?: string }) => {
    frameRef.current?.contentWindow?.postMessage({ type: PREVIEW_REFRESH, ...message }, window.location.origin)
  }, [])

  // One request at a time, always ending with the newest text
  const send = useCallback(
    async (json: string) => {
      const state = queue.current
      state.next = json
      if (state.sending) return
      state.sending = true
      while (state.next) {
        const current = state.next
        state.next = null
        try {
          const response = await fetch('/api/admin/preview', { method: 'POST', body: current })
          if (!response.ok) throw new Error((await response.json().catch(() => null))?.error)
          setError('')
        } catch (err) {
          setError((err instanceof Error && err.message) || 'The preview could not be updated.')
        }
      }
      state.sending = false
      setStored(true)
      setBusy(false)
      tell({ refresh: true })
    },
    [tell]
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusy(true)
      void send(body)
    }, TYPING_PAUSE)
    return () => clearTimeout(timer)
  }, [body, version, send])

  const ready = readyPath === path

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || event.origin !== window.location.origin) return
      if (event.data?.type === PREVIEW_READY) setReadyPath(path)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [path])

  useEffect(() => {
    if (ready) tell({ anchor })
  }, [ready, anchor, tell])

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(() =>
      setScale(Math.min(box.clientWidth / LAPTOP.width, box.clientHeight / LAPTOP.height))
    )
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!enlarged) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setEnlarged(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enlarged])

  const loading = busy || (!ready && !error)
  const SizeIcon = enlarged ? Minimize2 : Maximize2

  return (
    <PreviewContext value={report}>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:items-start">
        <div className="@container min-w-0">{children}</div>

        <aside
          aria-label="Live preview"
          className={enlarged ? 'fixed inset-0 z-[60] flex flex-col bg-white p-3 sm:p-4' : 'min-w-0 xl:sticky xl:top-0'}
        >
          <div className="mb-2 flex min-h-9 items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-bold text-stone-800">
              Live preview
              {loading && <Loader2 className="h-4 w-4 animate-spin text-stone-400" aria-label="Updating" />}
            </p>
            <button
              type="button"
              onClick={() => setEnlarged((value) => !value)}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              <SizeIcon className="h-3.5 w-3.5" />
              {enlarged ? 'Make smaller' : 'Make bigger'}
            </button>
          </div>

          <div
            ref={boxRef}
            className={`relative overflow-hidden rounded-md border border-stone-300 bg-white ${enlarged ? 'min-h-0 flex-1' : 'aspect-[16/10]'}`}
          >
            {stored && (
              <iframe
                key={path}
                ref={frameRef}
                title="Live preview of the website"
                src={`${path}${path.includes('?') ? '&' : '?'}${PREVIEW_PARAM}=${previewId}`}
                className="absolute left-1/2 top-0 max-w-none origin-top border-0"
                style={{ width: LAPTOP.width, height: LAPTOP.height, transform: `translateX(-50%) scale(${scale})` }}
              />
            )}
          </div>

          {error ? (
            <p className="mt-2 text-xs font-medium text-red-600">{error}</p>
          ) : (
            <p className="mt-2 text-xs text-stone-500">Unsaved changes show only here. The website changes when you save.</p>
          )}
        </aside>
      </div>
    </PreviewContext>
  )
}
