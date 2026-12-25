import type { Metadata } from 'next'
import Link from 'next/link'
import { PackageCheck, ScanSearch, Sprout, Truck } from 'lucide-react'
import { getHomeContent } from '@/actions/admin/homeContent'
import { AboutSection } from '@/components/storefront/AboutSection'
import { PageHeader } from '@/components/storefront/InfoPage'
import { ShopByCategory } from '@/components/storefront/ShopByCategory'

export const metadata: Metadata = {
  title: 'About Us',
  description: 'SAFA NATURALS brings you premium quality edible seeds, carefully sourced from trusted farms and hygienically packed.',
  alternates: { canonical: '/about' },
}

const STEPS = [
  { Icon: Sprout, title: 'Sourced with care', text: 'We choose pumpkin, chia and sunflower seeds from farms and suppliers we trust.' },
  { Icon: ScanSearch, title: 'Cleaned and checked', text: 'Seeds are sorted so that what reaches you is clean, whole and even.' },
  { Icon: PackageCheck, title: 'Packed hygienically', text: 'They are sealed in resealable pouches in 250g, 500g and 1kg sizes.' },
  { Icon: Truck, title: 'Sent to your door', text: 'We ship across India, with tracking details once your order is on its way.' },
]

export default async function AboutPage() {
  const content = await getHomeContent()

  return (
    <div className="overflow-x-clip bg-page pb-16">
      <PageHeader eyebrow="Our Story" title="Good food starts" accent="small" intro="We are SAFA NATURALS, a seed company from Jirapur in Madhya Pradesh. We keep it simple: good seeds and nothing added." />
      <AboutSection content={content.about} />
      <section className="pb-14">
        <div className="container-box">
          <h2 data-reveal="up" className="text-center font-serif text-3xl font-bold text-forest sm:text-5xl">
            From farm <span className="italic text-gold-text">to pouch</span>
          </h2>
          <ol data-reveal="each" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ Icon, title, text }) => (
              <li key={title} className="rounded-2xl bg-white p-6 shadow-sm">
                <Icon className="h-9 w-9 text-leaf" strokeWidth={1.6} />
                <h3 className="mt-4 text-lg font-bold text-forest">{title}</h3>
                <p className="text-base mt-1.5 leading-relaxed text-body">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <ShopByCategory content={content.shopByCategory} />
      <p className="mt-10 text-center">
        <Link href="/shop" className="inline-flex min-h-12 items-center gap-3 rounded-full bg-forest px-8 font-bold text-white hover:bg-forest-soft">
          Shop all seeds 
        </Link>
      </p>
    </div>
  )
}
