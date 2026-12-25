import Link from 'next/link'
import { Mail, Phone } from 'lucide-react'
import { getShippingConfig } from '@/actions/shipping'
import { getSite } from '@/lib/site'
import { shippingCopy } from '@/lib/shippingText'
import { telLink, type SiteContent } from '@/lib/siteContent'
import { LeafBranch } from './SectionBits'

type Heading = { eyebrow: string; titleFirst: string; titleHighlight: string; paragraph: string }

/** Dark page header used by the About, Benefits, Recipes, Blog, Contact and policy pages. */
export function PageHeader({ content }: { content: Heading }) {
  return (
    <header className="relative overflow-hidden bg-[linear-gradient(110deg,var(--color-forest-deep),var(--color-forest-soft))] px-5 pb-16 pt-12 text-center text-white sm:pb-20 sm:pt-16">
      <LeafBranch className="-right-5 -top-5 w-20 opacity-80 sm:-right-6 sm:-top-4 sm:w-52" />
      <LeafBranch className="-left-6 -top-4 hidden w-52 -scale-x-100 opacity-80 sm:block" />
      <p className="relative text-xs font-semibold uppercase tracking-[0.22em] text-gold-light sm:text-sm">{content.eyebrow}</p>
      <h1 className="relative mx-auto mt-3 max-w-3xl font-serif text-4xl font-bold leading-[1.1] sm:text-6xl">
        {content.titleFirst} {content.titleHighlight && <span className="italic text-gold-light">{content.titleHighlight}</span>}
      </h1>
      {content.paragraph && <p className="text-base relative mx-auto mt-4 max-w-2xl leading-relaxed text-on-dark sm:text-lg">{content.paragraph}</p>}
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

/** Admin text with several paragraphs: an empty line or a new line starts a paragraph, "- " starts a bullet point. */
export function RichText({ text, className = 'mt-3' }: { text: string; className?: string }) {
  const blocks: (string | string[])[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    if (/^[-•]\s+/.test(line)) {
      const point = line.replace(/^[-•]\s+/, '')
      const last = blocks[blocks.length - 1]
      if (Array.isArray(last)) last.push(point)
      else blocks.push([point])
    } else blocks.push(line)
  }

  return blocks.map((block, i) =>
    typeof block === 'string' ? (
      <p key={i} className={className}>
        {block}
      </p>
    ) : (
      <ul key={i} className={`${className} list-disc space-y-2 pl-5 marker:text-gold-text`}>
        {block.map((point, j) => (
          <li key={j}>{point}</li>
        ))}
      </ul>
    )
  )
}

type PolicyKey = 'shippingPolicy' | 'refundPolicy' | 'privacyPolicy' | 'terms'

/** Shared layout of the four policy pages. */
export async function PolicyPage({ section }: { section: PolicyKey }) {
  const [site, shipping] = await Promise.all([getSite(), getShippingConfig()])
  const page: SiteContent[PolicyKey] = site[section]
  const { contact, policyHelp } = site

  // "{shipping charges}" always follows Admin > Delivery Settings
  const charges = shippingCopy(shipping).freeForAll
    ? 'Shipping is free on all orders.'
    : `Shipping is free on orders of ₹${shipping.free_shipping_threshold} or more. For smaller orders the shipping charge is ₹${shipping.standard_shipping_cost}. You always see the final amount before you pay.`

  return (
    <>
      <PageHeader content={{ eyebrow: site.footer.policiesTitle, ...page }} />
      <PageBody narrow>
        <div className="space-y-9 text-base leading-relaxed text-body">
          {page.policySections.map((part, i) => (
            <section key={i}>
              <h2 className="font-serif text-2xl font-bold text-forest">{part.heading}</h2>
              <RichText text={part.body.replaceAll('{shipping charges}', charges)} />
            </section>
          ))}
          <section className="rounded-2xl bg-gold-soft p-6">
            <h2 className="font-serif text-xl font-bold text-forest">{policyHelp.title}</h2>
            <p className="mt-1">{policyHelp.paragraph}</p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 font-semibold text-forest">
              <a href={telLink(contact.phone)} className="inline-flex min-h-10 items-center gap-2 hover:underline">
                <Phone className="h-4 w-4" /> {contact.phone}
              </a>
              <a href={`mailto:${contact.email}`} className="inline-flex min-h-10 items-center gap-2 hover:underline">
                <Mail className="h-4 w-4" /> {contact.email}
              </a>
              <Link href="/contact" className="inline-flex min-h-10 items-center underline">
                {policyHelp.contactText}
              </Link>
            </div>
          </section>
        </div>
      </PageBody>
    </>
  )
}
