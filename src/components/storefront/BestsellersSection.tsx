import Link from 'next/link'
import { HOME_DEFAULTS, type HomeContent } from '@/lib/homeContent'
import type { CardProduct } from '@/lib/productCard'
import { ProductCard } from './ProductCard'
import { ProductSlider } from './ProductSlider'
import { MoreSeedsCard } from './MoreSeedsCard'
import { GoldRule } from './SectionBits'

export function BestsellersSection({ products, content = HOME_DEFAULTS.bestsellers }: { products: CardProduct[]; content?: HomeContent['bestsellers'] }) {
  return (
    <section id="bestsellers" className="scroll-mt-[calc(var(--header-height)+1rem)] pb-[clamp(2.5rem,6vw,7rem)] pt-2">
      <div className="container-box">
        <div data-reveal="up" className="mb-6 text-center sm:mb-8">
          <div className="flex items-center justify-center gap-4">
            <GoldRule />
            <h2 className="font-serif text-4xl font-bold italic leading-tight text-forest sm:text-5xl">
              {content.titleFirst} <span className="text-gold-shine">{content.titleHighlight}</span>
            </h2>
            <GoldRule flip />
          </div>
          <p className="mt-2 text-base text-body">{content.subtitle}</p>
        </div>

        {products.length > 0 ? (
          <ProductSlider label="Products">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
            {products.length === 3 && <MoreSeedsCard />}
          </ProductSlider>
        ) : (
          <p className="rounded-2xl bg-white p-8 text-center text-body">{content.emptyText}</p>
        )}

        <div data-reveal="up" className="mt-3 text-center sm:mt-8">
          <Link
            href={content.buttonLink || '/shop'}
            className="inline-flex min-h-12 items-center gap-3 rounded-full border-2 border-gold-deep bg-surface px-7 text-base font-bold text-forest transition-colors hover:bg-gold-light"
          >
            {content.buttonText}
          </Link>
        </div>
      </div>
    </section>
  )
}
