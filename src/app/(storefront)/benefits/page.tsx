import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ASSETS } from '@/constants/assets'
import { getHomeContent } from '@/actions/admin/homeContent'
import { BenefitsBanner } from '@/components/storefront/BenefitsBanner'
import { PageBody, PageHeader } from '@/components/storefront/InfoPage'

export const metadata: Metadata = {
  title: 'Benefits of Edible Seeds',
  description: 'What pumpkin, chia and sunflower seeds bring to your plate, how to eat them and how much to have.',
  alternates: { canonical: '/benefits' },
}

const SEEDS = [
  {
    name: 'Pumpkin Seeds',
    slug: 'pumpkin-seeds',
    image: ASSETS.categories.pumpkin,
    colour: 'bg-[#FBE3CF]',
    nutrients: 'Protein, magnesium, zinc',
    text: 'Magnesium supports normal muscle function and energy metabolism, and zinc supports the normal working of the immune system.',
    use: 'Snack on a small handful, or scatter over salads and soups.',
  },
  {
    name: 'Chia Seeds',
    slug: 'chia-seeds',
    image: ASSETS.categories.chia,
    colour: 'bg-[#EADDF1]',
    nutrients: 'Fibre, plant omega-3 (ALA), calcium',
    text: 'Fibre helps keep digestion regular and makes a meal more filling. Calcium is needed to maintain normal bones.',
    use: 'Soak for 20 to 30 minutes, then add to smoothies, curd or lemonade.',
  },
  {
    name: 'Sunflower Seeds',
    slug: 'sunflower-seeds',
    image: ASSETS.categories.sunflower,
    colour: 'bg-[#FDE9CF]',
    nutrients: 'Vitamin E, healthy fats, selenium',
    text: 'Vitamin E and selenium help protect cells from oxidative stress. Most of the fat in these seeds is unsaturated.',
    use: 'Add to poha, oats and bread dough, or dry roast with a little salt.',
  },
]

export default async function BenefitsPage() {
  const content = await getHomeContent()

  return (
    <>
      <PageHeader eyebrow="Health Benefits" title="Small seeds," accent="big benefits" intro="Seeds pack fibre, protein, minerals and good fats into a spoonful. Here is what each one brings to your plate." />
      <PageBody>
        <ul data-reveal="each" className="grid gap-5 lg:grid-cols-3">
          {SEEDS.map((seed) => (
            <li key={seed.slug} className={`flex flex-col rounded-[1.75rem] p-6 ${seed.colour}`}>
              <Image src={seed.image} alt={`Bowl of ${seed.name.toLowerCase()}`} width={400} height={345} sizes="240px" className="mx-auto h-auto w-52 drop-shadow-[0_10px_10px_rgba(60,30,10,0.25)]" />
              <h2 className="mt-5 font-serif text-3xl font-bold text-[#1E120D]">{seed.name}</h2>
              <p className="mt-1 font-semibold text-[#5B3A0A]">Source of: {seed.nutrients}</p>
              <p className="text-base mt-3 leading-relaxed text-[#3E2A20]">{seed.text}</p>
              <p className="text-base mb-5 mt-3 leading-relaxed text-[#3E2A20]">
                <strong>How to eat:</strong> {seed.use}
              </p>
              <Link href={`/product/${seed.slug}`} className="mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-[#1E120D] px-6 font-bold text-white hover:bg-[#3A2015]">
                Shop {seed.name} 
              </Link>
            </li>
          ))}
        </ul>
        <div className="my-10">
          <BenefitsBanner content={content.benefits} nested />
        </div>
        <section data-reveal="up" className="mx-auto max-w-[65ch] leading-relaxed text-[#4A352B]">
          <h2 className="font-serif text-2xl font-bold text-[#1E120D]">How much should I eat?</h2>
          <p className="mt-2">One to two tablespoons of seeds a day is a common serving. Increase slowly and drink enough water, because seeds are high in fibre.</p>
          <p className="mt-4">
            This page is general information and not medical advice. Seeds are a food, not a treatment for any disease. If you have an allergy, are pregnant or take regular medicine, please ask your doctor first.
          </p>
        </section>
      </PageBody>
    </>
  )
}
