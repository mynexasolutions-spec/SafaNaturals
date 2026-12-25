import Image from 'next/image'
import { Leaf } from 'lucide-react'
import { HOME_DEFAULTS, type HomeContent } from '@/lib/homeContent'
import { resolveHomeIcon } from '@/lib/homeIcons'
import { Eyebrow } from './SectionBits'

export function BenefitsBanner({ content = HOME_DEFAULTS.benefits, nested = false }: { content?: HomeContent['benefits']; nested?: boolean }) {
  return (
    <section id="benefits" className="scroll-mt-[calc(var(--header-height)+1rem)]">
      <div className={`${nested ? '' : 'container-box'} relative overflow-hidden rounded-[1.75rem] bg-[linear-gradient(100deg,var(--color-forest-deep),var(--color-forest-soft)_55%,var(--color-forest-deep))] lg:grid lg:grid-cols-[34%_26%_1fr] lg:items-center`}>
        <Image
          src={content.image}
          alt=""
          width={900}
          height={540}
          sizes="(max-width: 1024px) 60vw, 480px"
          className="absolute -right-16 -top-1 w-[52%] max-w-[300px] object-contain sm:right-0 lg:static lg:-ml-10 lg:w-[calc(100%+2.5rem)] lg:max-w-none lg:py-3"
        />
        <div data-reveal="up" className="relative px-5 pb-5 pt-7 sm:px-8 lg:px-4 lg:py-8">
          <Eyebrow dark>{content.badge}</Eyebrow>
          <h2 className="mt-2 font-serif text-3xl font-bold leading-[1.1] text-white sm:text-4xl xl:text-5xl">
            {content.titleFirst}
            <span className="block whitespace-nowrap italic text-gold-light">{content.titleHighlight}</span>
          </h2>
        </div>
        <ul data-reveal="group" className="relative grid grid-cols-3 gap-y-6 border-t border-gold/25 px-3 py-6 lg:my-7 lg:border-l lg:border-t-0 lg:py-1 lg:pl-6">
          {content.items.map((item, i) => {
            const Icon = resolveHomeIcon(item.icon, Leaf)
            return (
              <li
                key={item.label}
                className={`flex flex-col items-center gap-2 px-2 text-center text-sm font-medium leading-tight text-white sm:text-base ${i % 3 ? 'border-l border-gold/25' : ''}`}
              >
                <Icon className="h-8 w-8 text-gold-light" strokeWidth={1.6} />
                <span className="max-w-[12ch]">{item.label}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
