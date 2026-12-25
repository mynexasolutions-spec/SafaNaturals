'use client'

import { useEffect, useState, useTransition, type ReactNode } from 'react'
import Link from 'next/link'
import { Check, ExternalLink, Loader2, Save } from 'lucide-react'
import type { HeroLinkOptions } from '@/actions/admin/hero'
import { LivePreview, usePreviewDraft } from '@/components/admin/LivePreview'
import { Node } from './FormFields'
import { SectionSelector } from './SectionSelector'
import type { SectionTab } from './formMeta'

type Content = Record<string, unknown>
type Status = { kind: 'idle' | 'saved' | 'error'; message?: string }
type SaveResult = { success: true; section: unknown } | { success: false; error: string }
type Panel = (value: unknown, onChange: (next: unknown) => void) => ReactNode

type Props = {
  tabs: SectionTab[]
  /** Saved content, one entry per section */
  initial: Content
  /** Default content; the form of a section is generated from its shape */
  templates: Content
  linkOptions: HeroLinkOptions
  save: (key: string, value: unknown) => Promise<SaveResult>
  /** Turns the content into what the live preview draws */
  toDraft: (content: Content, activeKey: string) => Content
  /** Something the admin should know about the open section */
  warning?: (content: Content, activeKey: string) => string | null
  /** Sections with their own editor instead of the generated form */
  panels?: Record<string, Panel>
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

function DraftContent({ content }: { content: Content }) {
  usePreviewDraft({ content })
  return null
}

/** Tabs, form, save bar and live preview for website content. Used by Home Customization and Website Pages. */
export function ContentEditor({ tabs, initial, templates, linkOptions, save, toDraft, warning, panels = {} }: Props) {
  const [content, setContent] = useState<Content>(initial)
  const [saved, setSaved] = useState<Content>(initial)
  const [activeKey, setActiveKey] = useState(tabs[0].key)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [isPending, startTransition] = useTransition()

  const active = tabs.find((tab) => tab.key === activeKey) ?? tabs[0]
  const key = active.key
  const editable = key in content
  const isDirty = (tabKey: string) => !sameJson(content[tabKey], saved[tabKey])
  const anyDirty = tabs.some((tab) => isDirty(tab.key))
  const dirty = isDirty(key)
  const path = active.path ?? '/'

  useEffect(() => {
    if (!anyDirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [anyDirty])

  const selectTab = (next: string) => {
    setActiveKey(next)
    setStatus({ kind: 'idle' })
  }

  const setSection = (value: unknown) => {
    setContent((prev) => ({ ...prev, [key]: value }))
    setStatus({ kind: 'idle' })
  }

  const handleSave = () =>
    startTransition(async () => {
      const result = await save(key, content[key])
      if (result.success) {
        setContent((prev) => ({ ...prev, [key]: result.section }))
        setSaved((prev) => ({ ...prev, [key]: result.section }))
        setStatus({ kind: 'saved', message: 'Saved. The change is live on the website.' })
      } else {
        setStatus({ kind: 'error', message: result.error })
      }
    })

  return (
    <div className="space-y-6">
      <SectionSelector tabs={tabs} activeKey={key} onSelect={selectTab} isDirty={isDirty} />

      <LivePreview path={path} anchor={active.anchor}>
        <DraftContent content={toDraft(content, key)} />

        <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-stone-900">{active.label}</h2>
              <p className="mt-0.5 text-sm text-stone-500">{active.description}</p>
            </div>

            <a
              href={active.anchor ? `${path}#${active.anchor}` : path}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-stone-500 hover:text-stone-900"
            >
              View on website
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="space-y-5 p-4 sm:p-6">
            {warning?.(content, key) && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{warning(content, key)}</p>}
            {active.note && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <span>{active.note.text}</span>
                <Link href={active.note.href} className="font-bold underline underline-offset-2">
                  {active.note.linkText}
                </Link>
              </div>
            )}

            {panels[key]
              ? panels[key](content[key], setSection)
              : editable && (
                  <Node
                    key={key}
                    nodeKey={key}
                    value={content[key]}
                    template={templates[key]}
                    onChange={setSection}
                    ctx={{ section: key, linkOptions }}
                  />
                )}
          </div>

          {editable && (
            <div className="sticky bottom-0 z-10 flex flex-col gap-2 rounded-b-2xl border-t border-stone-100 bg-white/95 p-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:p-4 sm:px-6">
              <div className="min-h-5 text-center text-sm font-medium sm:text-left">
                {status.kind === 'saved' && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600">
                    <Check className="h-4 w-4 shrink-0" />
                    {status.message}
                  </span>
                )}
                {status.kind === 'error' && <span className="text-red-600">{status.message}</span>}
                {status.kind === 'idle' && dirty && <span className="text-gold-text">You have unsaved changes.</span>}
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={isPending || !dirty}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-stone-900 px-6 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-stone-800 active:scale-95 disabled:cursor-default disabled:opacity-40 sm:w-auto sm:py-2.5"
              >
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save changes
              </button>
            </div>
          )}
        </div>
      </LivePreview>
    </div>
  )
}
