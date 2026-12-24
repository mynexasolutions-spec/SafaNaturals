import Image from 'next/image'
import { Leaf } from 'lucide-react'
import { ASSETS } from '@/constants/assets'
import { HOME_DEFAULTS, type HomeContent } from '@/lib/homeContent'
import { resolveHomeIcon } from '@/lib/homeIcons'
import { Eyebrow, LeafBranch } from './SectionBits'

export function AboutSection({ content = HOME_DEFAULTS.about }: { content?: HomeContent['about'] }) {
  return (
    <section id="about" className="relative scroll-mt-[calc(var(--header-height)+1rem)] py-[clamp(2.5rem,6vw,7rem)]">
      <LeafBranch className="-left-8 top-0 hidden w-28 -scale-x-100 lg:block" />
      <LeafBranch className="-right-4 top-2 w-24 opacity-90 lg:w-44" />
      <div className="relative container-box grid items-center gap-7 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <div data-reveal="photo" className="relative aspect-[3/2] overflow-hidden rounded-[2rem] rounded-tl-[4.5rem] border-2 border-[#DDA64A] shadow-[0_18px_40px_rgba(30,18,13,0.18)] lg:rounded-tl-[7rem]">
          <Image src={content.image} alt={content.alt} fill sizes="(max-width: 1024px) 100vw, 660px" className="object-cover" />
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" className="absolute right-0 top-0 h-[34%] w-[62%]">
            <defs>
              <linearGradient id="about-gold" x1="0" x2="1">
                <stop offset="0" stopColor="#C98A1C" />
                <stop offset="1" stopColor="#F3D08C" />
              </linearGradient>
            </defs>
            <path d="M0 0 C38 2 52 34 100 36 L100 0 Z" fill="url(#about-gold)" />
          </svg>
          <div className="absolute left-4 top-4 flex h-24 w-24 flex-col items-center justify-center rounded-full border border-[#DDA64A] bg-[radial-gradient(circle_at_50%_35%,#3B4D17,#16200A)] text-white sm:left-6 sm:top-6 sm:h-32 sm:w-32">
            <Image src={ASSETS.icon} alt="" width={64} height={64} className="h-9 w-9 object-contain sm:h-12 sm:w-12" />
            <span className="mt-0.5 font-serif text-lg font-semibold leading-none sm:text-2xl">SAFA</span>
            <span className="mt-0.5 text-[7px] font-semibold tracking-[0.22em] sm:text-[9px]">NATURALS</span>
          </div>
        </div>

        <div data-reveal="each">
          <Eyebrow>{content.badge}</Eyebrow>
          <h2 className="mt-3 font-serif text-4xl font-bold leading-[1.08] text-[#1E120D] sm:text-5xl">
            {content.titleFirst}
            <span className="block italic text-[#4A6B16]">{content.titleHighlight}</span>
          </h2>
          <p className="text-base mt-4 leading-relaxed text-[#4A352B] sm:text-lg">{content.paragraph}</p>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {content.features.map((feature) => {
              const Icon = resolveHomeIcon(feature.icon, Leaf)
              return (
                <li
                  key={feature.label}
                  className="flex items-center gap-3 rounded-2xl bg-white/80 p-3 text-sm font-semibold leading-tight text-[#1E120D] shadow-sm sm:flex-col sm:bg-transparent sm:p-0 sm:text-center sm:shadow-none"
                >
                  <Icon className="h-8 w-8 shrink-0 text-[#4A6B16]" strokeWidth={1.6} />
                  <span className="sm:max-w-[10ch]">{feature.label}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
