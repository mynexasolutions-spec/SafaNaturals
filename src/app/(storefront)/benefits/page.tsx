import Image from 'next/image'
import Link from 'next/link'
import { BenefitsBanner } from '@/components/storefront/BenefitsBanner'
import { PageBody, PageHeader, RichText } from '@/components/storefront/InfoPage'
import { getHome, getSite, getT, pageMetadata } from '@/lib/site'

export const generateMetadata = () => pageMetadata('benefitsPage', '/benefits')

const CARD_COLOURS = ['bg-[#FBEFC8]', 'bg-[#E3EFDA]', 'bg-[#F8F1CF]']

export default async function BenefitsPage() {
  const [content, { benefitsPage: page }, tx] = await Promise.all([getHome(), getSite(), getT()])

  return (
    <>
      <PageHeader content={page} />
      <PageBody>
        <ul data-reveal="each" className="grid gap-5 lg:grid-cols-3">
          {page.seeds.map((seed, i) => (
            <li key={i} className={`flex flex-col rounded-[1.75rem] p-6 ${CARD_COLOURS[i % CARD_COLOURS.length]}`}>
              <Image src={seed.image} alt={seed.title} width={400} height={345} sizes="240px" className="mx-auto h-auto w-52 drop-shadow-[0_10px_10px_rgba(20,50,10,0.25)]" />
              <h2 className="mt-5 font-serif text-3xl font-bold text-forest">{seed.title}</h2>
              <p className="mt-1 font-semibold text-gold-text">{tx('Source of:')} {seed.nutrients}</p>
              <p className="text-base mt-3 leading-relaxed text-body">{seed.description}</p>
              <p className="text-base mb-5 mt-3 leading-relaxed text-body">
                <strong>{tx('How to eat:')}</strong> {seed.howToEat}
              </p>
              <Link href={seed.buttonLink || '/shop'} className="mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-forest px-6 font-bold text-white hover:bg-forest-soft">
                {seed.buttonText}
              </Link>
            </li>
          ))}
        </ul>
        <div className="my-10">
          <BenefitsBanner content={content.benefits} nested />
        </div>
        <section data-reveal="up" className="mx-auto max-w-[65ch] leading-relaxed text-body">
          <h2 className="font-serif text-2xl font-bold text-forest">{page.noteTitle}</h2>
          <RichText text={page.body} />
        </section>
      </PageBody>
    </>
  )
}
