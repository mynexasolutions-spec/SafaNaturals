import Image from 'next/image'
import Link from 'next/link'
import { HOME_DEFAULTS, type HomeContent } from '@/lib/homeContent'
import { Eyebrow } from './SectionBits'

export function DailyRoutineSection({ content = HOME_DEFAULTS.routine }: { content?: HomeContent['routine'] }) {
  return (
    <section id="routine" className="scroll-mt-[calc(var(--header-height)+1rem)] overflow-hidden py-[clamp(2.5rem,6vw,7rem)]">
      <div className="container-box grid items-center gap-7 lg:grid-cols-[minmax(270px,25%)_1fr] lg:gap-12">
        <div data-reveal="each">
          <Eyebrow>{content.badge}</Eyebrow>
          <h2 className="mt-3 font-serif text-4xl font-bold leading-[1.08] text-[#1E120D]">
            {content.titleFirst}
            <span className="block italic text-[#9A5F08]">{content.titleHighlight}</span>
          </h2>
          <p className="text-base mt-3 max-w-md leading-relaxed text-[#4A352B]">{content.paragraph}</p>
          <Link
            href={content.buttonLink || '/recipes'}
            className="mt-5 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#3A2015] px-6 font-bold text-white transition-colors hover:bg-[#1E120D]"
          >
            {content.buttonText}
          </Link>
        </div>
        {/* The frame is slanted and the photo inside is slanted back, so only the edges look angled */}
        <ul data-reveal="photos" className="grid grid-cols-2 gap-3 px-2 lg:grid-cols-4 lg:gap-4 lg:px-5">
          {content.tiles.map((tile) => (
            <li key={`${tile.title}-${tile.image}`}>
              <Link href={tile.href || '/recipes'} className="group relative block aspect-square -skew-x-6 overflow-hidden rounded-2xl bg-[#1E120D] shadow-lg lg:aspect-[4/5] lg:-skew-x-[8deg]">
                <span className="absolute -inset-x-[14%] inset-y-0 skew-x-6 lg:skew-x-[8deg]">
                  <Image src={tile.image} alt="" fill sizes="(max-width: 1024px) 55vw, 300px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                </span>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#150B07] to-transparent pb-4 pt-12 text-center">
                  <span className="inline-block skew-x-6 text-lg font-bold text-white lg:skew-x-[8deg]">{tile.title}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
