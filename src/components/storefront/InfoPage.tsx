import Link from 'next/link'
import { Mail, Phone } from 'lucide-react'
import { CONTACT } from '@/lib/seo'
import { LeafBranch } from './SectionBits'

/** Dark page header used by the About, Benefits, Recipes, Blog, Contact and policy pages. */
export function PageHeader({ eyebrow, title, accent, intro }: { eyebrow: string; title: string; accent?: string; intro?: string }) {
  return (
    <header className="relative overflow-hidden bg-[linear-gradient(110deg,var(--color-forest-deep),var(--color-forest-soft))] px-5 pb-16 pt-12 text-center text-white sm:pb-20 sm:pt-16">
      <LeafBranch className="-right-5 -top-5 w-20 opacity-80 sm:-right-6 sm:-top-4 sm:w-52" />
      <LeafBranch className="-left-6 -top-4 hidden w-52 -scale-x-100 opacity-80 sm:block" />
      <p className="relative text-xs font-semibold uppercase tracking-[0.22em] text-gold-light sm:text-sm">{eyebrow}</p>
      <h1 className="relative mx-auto mt-3 max-w-3xl font-serif text-4xl font-bold leading-[1.1] sm:text-6xl">
        {title} {accent && <span className="italic text-gold-light">{accent}</span>}
      </h1>
      {intro && <p className="text-base relative mx-auto mt-4 max-w-2xl leading-relaxed text-on-dark sm:text-lg">{intro}</p>}
    </header>
  )
}

export function PageBody({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <div className="relative z-10 -mt-7 rounded-t-[1.75rem] bg-page pb-16 pt-10 sm:pt-14">
      <div className="container-box">{narrow ? <div className="mx-auto max-w-[65ch]">{children}</div> : children}</div>
    </div>
  )
}

export type PolicySection = { heading: string; paragraphs?: string[]; points?: string[] }

/** Shared layout of the four policy pages. */
export function PolicyPage({ title, accent, intro, sections }: { title: string; accent: string; intro: string; sections: PolicySection[] }) {
  return (
    <>
      <PageHeader eyebrow="Our Policies" title={title} accent={accent} intro={intro} />
      <PageBody narrow>
        <div className="space-y-9 text-base leading-relaxed text-body">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-serif text-2xl font-bold text-forest">{section.heading}</h2>
              {section.paragraphs?.map((text) => (
                <p key={text} className="mt-3">
                  {text}
                </p>
              ))}
              {section.points && (
                <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-gold-text">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <section className="rounded-2xl bg-gold-soft p-6">
            <h2 className="font-serif text-xl font-bold text-forest">Need help?</h2>
            <p className="mt-1">Our team is available Monday to Saturday, 9 AM to 7 PM.</p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 font-semibold text-forest">
              <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`} className="inline-flex min-h-10 items-center gap-2 hover:underline">
                <Phone className="h-4 w-4" /> {CONTACT.phone}
              </a>
              <a href={`mailto:${CONTACT.email}`} className="inline-flex min-h-10 items-center gap-2 hover:underline">
                <Mail className="h-4 w-4" /> {CONTACT.email}
              </a>
              <Link href="/contact" className="inline-flex min-h-10 items-center underline">
                Contact page
              </Link>
            </div>
          </section>
        </div>
      </PageBody>
    </>
  )
}
