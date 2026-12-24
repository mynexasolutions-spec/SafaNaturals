import Image from 'next/image'
import { ASSETS } from '@/constants/assets'

/** Small spaced-out label above a heading. */
export function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return dark ? (
    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9A93A]">{children}</span>
  ) : (
    <span className="inline-block rounded-full bg-[#F8E3CC] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[#3A2015]">
      {children}
    </span>
  )
}

/** The tapered gold line on both sides of a centred heading. */
export function GoldRule({ flip = false }: { flip?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`hidden h-[2px] w-16 shrink-0 rounded-full from-transparent to-[#C98A1C] min-[400px]:block sm:w-24 ${flip ? 'bg-gradient-to-l' : 'bg-gradient-to-r'}`}
    />
  )
}

/** Purely decorative leaf branch. Position it with className; it enters from the right edge by default. */
export function LeafBranch({ className = '', src = ASSETS.leaves }: { className?: string; src?: string }) {
  return (
    <Image src={src} alt="" aria-hidden width={400} height={366} sizes="200px" className={`pointer-events-none absolute select-none ${className}`} />
  )
}
