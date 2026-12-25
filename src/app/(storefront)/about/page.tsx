import Link from 'next/link'
import { Leaf } from 'lucide-react'
import { AboutSection } from '@/components/storefront/AboutSection'
import { PageHeader } from '@/components/storefront/InfoPage'
import { ShopByCategory } from '@/components/storefront/ShopByCategory'
import { resolveHomeIcon } from '@/lib/homeIcons'
import { getHome, getSite, pageMetadata } from '@/lib/site'

export const generateMetadata = () => pageMetadata('aboutPage', '/about')

export default async function AboutPage() {
  const [content, { aboutPage: page }] = await Promise.all([getHome(), getSite()])

  return (
    <div className="overflow-x-clip bg-page pb-16">
      <PageHeader content={page} />
      <AboutSection content={content.about} />
      <section className="pb-14">
        <div className="container-box">
          <h2 data-reveal="up" className="text-center font-serif text-3xl font-bold text-forest sm:text-5xl">
            {page.stepsTitleFirst} <span className="italic text-gold-shine">{page.stepsTitleHighlight}</span>
          </h2>
          <ol data-reveal="each" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {page.steps.map((step, i) => {
              const Icon = resolveHomeIcon(step.icon, Leaf)
              return (
                <li key={i} className="rounded-2xl bg-white p-6 shadow-sm">
                  <Icon className="h-9 w-9 text-leaf" strokeWidth={1.6} />
                  <h3 className="mt-4 text-lg font-bold text-forest">{step.title}</h3>
                  <p className="text-base mt-1.5 leading-relaxed text-body">{step.description}</p>
                </li>
              )
            })}
          </ol>
        </div>
      </section>
      <ShopByCategory content={content.shopByCategory} />
      <p className="mt-10 text-center">
        <Link href={page.buttonLink || '/shop'} className="inline-flex min-h-12 items-center gap-3 rounded-full bg-forest px-8 font-bold text-white hover:bg-forest-soft">
          {page.buttonText}
        </Link>
      </p>
    </div>
  )
}
