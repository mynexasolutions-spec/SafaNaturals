import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Clock } from 'lucide-react'
import { PageBody, PageHeader } from '@/components/storefront/InfoPage'
import { RECIPES } from '@/constants/journal'

export const metadata: Metadata = {
  title: 'Easy Seed Recipes',
  description: 'Simple smoothie, salad, yogurt and oatmeal recipes with pumpkin, chia and sunflower seeds.',
  alternates: { canonical: '/recipes' },
}

export default function RecipesPage() {
  return (
    <>
      <PageHeader eyebrow="Ways to Enjoy" title="Add seeds to your" accent="daily routine" intro="Quick recipes with ingredients you probably already have at home." />
      <PageBody>
        <ul data-reveal="each" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {RECIPES.map((recipe) => (
            <li key={recipe.slug}>
              <Link href={`/recipes/${recipe.slug}`} className="group block h-full overflow-hidden rounded-[1.5rem] bg-white shadow-sm transition-shadow hover:shadow-xl">
                <span className="relative block aspect-square overflow-hidden">
                  <Image src={recipe.image} alt={recipe.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 290px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                </span>
                <span className="block p-5">
                  <span className="block font-serif text-xl font-bold leading-tight text-[#1E120D]">{recipe.name}</span>
                  <span className="mt-2 flex items-center gap-1.5 text-sm text-[#5A433B]">
                    <Clock className="h-4 w-4" /> {recipe.time}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </PageBody>
    </>
  )
}
