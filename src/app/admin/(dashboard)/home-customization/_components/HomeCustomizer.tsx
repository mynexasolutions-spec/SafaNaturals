'use client'

import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import { saveHomeSection } from '@/actions/admin/homeContent'
import type { HeroLinkOptions } from '@/actions/admin/hero'
import { HOME_DEFAULTS, showHomeSection, type HomeContent } from '@/lib/homeContent'
import { ContentEditor } from './ContentEditor'
import { LAYOUT_LABELS, SECTION_TABS } from './formMeta'

const iconButton =
  'flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent'

function LayoutEditor({ value, onChange }: { value: HomeContent['layout']; onChange: (next: HomeContent['layout']) => void }) {
  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= value.length) return
    const next = [...value]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  const toggle = (index: number) => onChange(value.map((item, i) => (i === index ? { ...item, visible: !item.visible } : item)))

  return (
    <div className="space-y-2">
      {value.map((item, index) => {
        const meta = LAYOUT_LABELS[item.id]
        if (!meta) return null
        const { label, Icon } = meta

        return (
          <div
            key={item.id}
            className={`flex items-center gap-2 rounded-2xl border p-2.5 transition-colors sm:gap-3 sm:p-3 ${
              item.visible ? 'border-stone-200 bg-white' : 'border-stone-200/70 bg-stone-50 opacity-70'
            }`}
          >
            <span className="hidden w-6 shrink-0 text-center text-xs font-bold text-stone-400 sm:block">{index + 1}</span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-text">
              <Icon className="h-4 w-4" />
            </span>
            <p className="min-w-0 flex-1 text-sm font-bold leading-snug text-stone-800 sm:truncate">{label}</p>

            <button
              type="button"
              onClick={() => toggle(index)}
              aria-label={item.visible ? 'Shown. Tap to hide' : 'Hidden. Tap to show'}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-bold transition-colors sm:px-3 sm:py-1.5 ${
                item.visible ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-stone-200 text-stone-600 hover:bg-stone-300'
              }`}
            >
              {item.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{item.visible ? 'Shown' : 'Hidden'}</span>
            </button>

            <div className="flex shrink-0 items-center">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className={iconButton} aria-label="Move up">
                <span className="text-xs font-bold">Up</span>
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === value.length - 1}
                className={iconButton}
                aria-label="Move down"
              >
                <span className="text-xs font-bold">Down</span>
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function HeroPanel() {
  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-6 text-center">
      <p className="text-sm font-bold text-stone-800">The hero banner has its own manager</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">
        Slides, images, text on or off, banner visibility and the link of each image are all managed in Hero Slides.
      </p>
      <Link
        href="/admin/hero-slides"
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-leaf px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-leaf"
      >
        Open Hero Slides
      </Link>
    </div>
  )
}

export function HomeCustomizer({ initial, linkOptions }: { initial: HomeContent; linkOptions: HeroLinkOptions }) {
  return (
    <ContentEditor
      tabs={SECTION_TABS}
      initial={initial}
      templates={HOME_DEFAULTS}
      linkOptions={linkOptions}
      save={saveHomeSection}
      toDraft={(home, key) => ({ home: showHomeSection(home as HomeContent, key) })}
      warning={(home, key) =>
        (home as HomeContent).layout.some((item) => item.id === key && !item.visible)
          ? 'This section is hidden on the website. Switch it on in Sections & Order.'
          : null
      }
      panels={{
        hero: () => <HeroPanel />,
        layout: (value, onChange) => <LayoutEditor value={value as HomeContent['layout']} onChange={onChange} />,
      }}
    />
  )
}
