import Link from 'next/link'
import Image from 'next/image'
import { getSite } from '@/lib/site'

/**
 * Fills the fourth place of a product row while the shop has only three products.
 * Hidden on tablets, where three products already fill the row.
 */
export async function MoreSeedsCard() {
  const { moreSeedsCard: card } = await getSite()
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[1.6rem] bg-[#D6E6C6] shadow-[0_8px_26px_rgba(11,61,11,0.10)] sm:hidden lg:flex">
      <div className="flex aspect-square items-center justify-center p-[12%]">
        <Image
          src={card.image}
          alt=""
          width={640}
          height={569}
          sizes="(max-width: 640px) 50vw, 25vw"
          className="h-auto w-full object-contain drop-shadow-[0_10px_10px_rgba(20,50,10,0.25)]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:p-3 2xl:p-4">
        <h3 className="text-base font-bold leading-tight text-forest 2xl:text-lg">{card.title}</h3>
        <p className="text-base leading-snug text-body">{card.paragraph}</p>
        <Link href={card.buttonLink || '/contact'} className="mt-auto flex min-h-11 items-center justify-center rounded-xl bg-forest px-3 text-sm font-bold text-white transition-colors hover:bg-forest-soft">
          {card.buttonText}
        </Link>
      </div>
    </article>
  )
}
