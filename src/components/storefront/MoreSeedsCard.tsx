import Link from 'next/link'
import Image from 'next/image'
import { ASSETS } from '@/constants/assets'

/**
 * Fills the fourth place of a product row while the shop has only three products.
 * Hidden on tablets, where three products already fill the row.
 */
export function MoreSeedsCard() {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[1.6rem] bg-[#DEE5D4] shadow-[0_8px_26px_rgba(30,18,13,0.10)] sm:hidden lg:flex">
      <div className="flex aspect-square items-center justify-center p-[12%]">
        <Image
          src={ASSETS.categories.other}
          alt="Bowl of mixed seeds"
          width={640}
          height={569}
          sizes="(max-width: 640px) 50vw, 25vw"
          className="h-auto w-full object-contain drop-shadow-[0_10px_10px_rgba(60,30,10,0.25)]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:p-3 2xl:p-4">
        <h3 className="text-base font-bold leading-tight text-[#1E120D] 2xl:text-lg">Other Seeds</h3>
        <p className="text-base leading-snug text-[#3E2A20]">Need a bulk pack? Ask us.</p>
        <Link href="/contact" className="mt-auto flex min-h-11 items-center justify-center rounded-xl bg-[#1E120D] px-3 text-sm font-bold text-white transition-colors hover:bg-[#4A2C1D]">
          Contact Us
        </Link>
      </div>
    </article>
  )
}
