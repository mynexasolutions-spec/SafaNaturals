import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Clock, Users } from 'lucide-react'
import { JsonLd } from '@/components/seo/JsonLd'
import { getProductName, getRecipes } from '@/lib/journal'
import { absoluteUrl } from '@/lib/seo'
import { getSite, getT } from '@/lib/site'

/** One entry per line in the admin form */
const lines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean)

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const recipe = (await getRecipes()).find((r) => r.slug === slug)
  if (!recipe) return {}
  return {
    title: `${recipe.name} Recipe`,
    description: recipe.intro,
    alternates: { canonical: `/recipes/${slug}` },
    openGraph: { title: recipe.name, description: recipe.intro, images: [recipe.image] },
  }
}

export default async function RecipePage({ params }: Props) {
  const { slug } = await params
  const recipe = (await getRecipes()).find((r) => r.slug === slug)
  if (!recipe) notFound()

  const [tx, { brand }, productName] = await Promise.all([getT(), getSite(), getProductName(recipe.product_slug)])
  const ingredients = lines(recipe.ingredients)
  const steps = lines(recipe.steps)

  return (
    <article className="bg-page pb-16 pt-6 lg:pt-10">
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Recipe',
            name: recipe.name,
            description: recipe.intro,
            image: [absoluteUrl(recipe.image)],
            author: { '@type': 'Organization', name: brand.siteName },
            recipeIngredient: ingredients,
            recipeInstructions: steps.map((text) => ({ '@type': 'HowToStep', text })),
          },
        ]}
      />
      <div className="container-box">
        <Link href="/recipes" className="inline-flex min-h-11 items-center gap-2 font-semibold text-gold-text hover:underline">
          {tx('All recipes')}
        </Link>
        <div className="mt-2 grid items-center gap-6 lg:grid-cols-2 lg:gap-12">
          <div className="relative aspect-square overflow-hidden rounded-[1.75rem]">
            <Image src={recipe.image} alt={recipe.name} fill priority sizes="(max-width: 1024px) 100vw, 530px" className="object-cover" />
          </div>
          <div>
            <h1 className="font-serif text-4xl font-bold leading-[1.1] text-forest sm:text-5xl">{recipe.name}</h1>
            <p className="text-base mt-3 text-lg leading-relaxed text-body">{recipe.intro}</p>
            <p className="mt-4 flex flex-wrap gap-5 font-semibold text-leaf">
              <span className="flex items-center gap-2">
                <Clock className="h-5 w-5" /> {recipe.time}
              </span>
              <span className="flex items-center gap-2">
                <Users className="h-5 w-5" /> {recipe.serves}
              </span>
            </p>
            <Link href={productName ? `/product/${recipe.product_slug}` : '/shop'} className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-full bg-forest px-7 font-bold text-white hover:bg-forest-soft">
              {tx('Shop')} {productName || tx('seeds')}
            </Link>
          </div>
        </div>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-12">
          <section className="rounded-[1.75rem] bg-gold-soft p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-bold text-forest">{tx('Ingredients')}</h2>
            <ul className="mt-3 divide-y divide-gold-line text-body">
              {ingredients.map((item) => (
                <li key={item} className="py-2.5">
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section className="lg:py-8">
            <h2 className="font-serif text-2xl font-bold text-forest">{tx('Method')}</h2>
            <ol className="mt-4 space-y-5">
              {steps.map((step, i) => (
                <li key={step} className="flex gap-4 text-lg leading-relaxed text-body">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold font-bold text-forest">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </article>
  )
}
