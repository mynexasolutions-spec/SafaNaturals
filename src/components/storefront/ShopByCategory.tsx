import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { FALLBACK_CATEGORIES } from '@/constants/fallbackProducts'
import { ASSETS } from '@/constants/assets'
import { HOME_DEFAULTS, type HomeContent } from '@/lib/homeContent'
import { Eyebrow, LeafBranch } from './SectionBits'

type CategoryCard = { name: string; slug: string; image: string }

const PREFERRED_ORDER = FALLBACK_CATEGORIES.map((c) => c.slug)
const CARD_COLOURS = ['bg-[#FBEFC8]', 'bg-[#E3EFDA]', 'bg-[#F8F1CF]', 'bg-[#D6E6C6]']

const imageFor = (slug: string) => FALLBACK_CATEGORIES.find((c) => c.slug === slug)?.image_url ?? ASSETS.categories.other
const rank = (slug: string) => (PREFERRED_ORDER.includes(slug) ? PREFERRED_ORDER.indexOf(slug) : PREFERRED_ORDER.length)

async function getCategoryCards(): Promise<CategoryCard[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.from('categories').select('name, slug, image_url').eq('is_active', true).order('name')
    if (error || !data || data.length === 0) throw new Error('no categories')
    return data
      .map((c) => ({ name: c.name as string, slug: c.slug as string, image: (c.image_url as string | null) || imageFor(c.slug) }))
      .sort((a, b) => rank(a.slug) - rank(b.slug))
  } catch {
    return FALLBACK_CATEGORIES.map((c) => ({ name: c.name, slug: c.slug, image: c.image_url }))
  }
}

export async function ShopByCategory({ content = HOME_DEFAULTS.shopByCategory }: { content?: HomeContent['shopByCategory'] }) {
  const categories = await getCategoryCards()

  return (
    <section id="shop-by-category" className="relative z-20 scroll-mt-[calc(var(--header-height)+1rem)] pt-6 lg:pt-10">
      <LeafBranch className="-right-6 top-0 hidden w-40 lg:block" />
      <div className="container-box flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-8 lg:rounded-[2rem] lg:bg-surface lg:p-7 lg:shadow-[0_14px_40px_rgba(11,61,11,0.10)]">
        <div data-reveal="up" className="flex flex-col items-center gap-2 text-center lg:w-[270px] lg:shrink-0 lg:items-start lg:text-left">
          <Eyebrow>{content.badge}</Eyebrow>
          <h2 className="font-serif text-3xl font-bold italic leading-[1.1] text-forest lg:text-5xl">{content.title}</h2>
          <Link href={content.buttonLink || '/shop'} className="mt-2 hidden min-h-11 items-center rounded-full bg-gold-light px-5 font-bold text-forest transition-colors hover:bg-gold lg:inline-flex">
            View all
          </Link>
        </div>

        <ul data-reveal="each" className="grid flex-1 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {categories.map((category, i) => (
            <li key={category.slug}>
              <Link
                href={`/shop?category=${category.slug}`}
                className={`group flex h-full flex-col items-center gap-2 rounded-2xl p-3 text-center transition-shadow hover:shadow-lg sm:flex-row sm:gap-4 sm:p-4 sm:text-left lg:flex-col lg:gap-2 lg:px-3 lg:pb-5 lg:pt-4 lg:text-center ${CARD_COLOURS[(i + Math.floor(i / 4)) % CARD_COLOURS.length]}`}
              >
                <Image
                  src={category.image}
                  alt=""
                  width={320}
                  height={275}
                  sizes="(max-width: 1024px) 110px, 12vw"
                  className="h-auto w-24 shrink-0 object-contain drop-shadow-[0_8px_8px_rgba(20,50,10,0.25)] transition-transform duration-500 group-hover:scale-105 sm:w-28 lg:w-[clamp(120px,11.5vw,250px)]"
                />
                <span className="min-w-0 text-base sm:flex-1 font-bold leading-tight text-forest sm:text-lg lg:max-w-[9ch] lg:flex-none">{category.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
