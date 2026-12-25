import Link from 'next/link'
import Image from 'next/image'
import { Mail, MapPin, Phone } from 'lucide-react'
import { getSite } from '@/lib/site'
import { contactAddress, socialLinks, telLink } from '@/lib/siteContent'
import { SocialIcon } from './SocialIcon'
import { LeafBranch } from './SectionBits'

const linkClass = 'inline-block py-1.5 text-base text-on-dark transition-colors hover:text-gold-light'

function LinkColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div className="lg:border-l lg:border-white/15 lg:pl-10">
      <h2 className="mb-2 text-base font-bold text-gold-light">{title}</h2>
      <ul>
        {links.map(({ label, href }, i) => (
          <li key={i}>
            <Link href={href || '/'} className={linkClass}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export async function Footer() {
  const { brand, contact, footer } = await getSite()
  const social = socialLinks(contact)

  return (
    <footer id="footer" className="relative overflow-hidden rounded-t-[2rem] bg-forest pb-28 pt-10 text-white lg:pb-6 lg:pt-14">
      <LeafBranch className="-right-8 bottom-16 hidden w-44 rotate-90 opacity-80 lg:block" />
      <div className="relative container-main">
        <div className="grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-[1.2fr_0.8fr_1.3fr_1fr]">
          <div className="col-span-2 flex flex-col items-center text-center lg:col-span-1 lg:-translate-x-[var(--logo-shift)] lg:items-start lg:text-left">
            <Link href="/" aria-label={`${brand.siteName} home`}>
              <Image src={brand.logoOnDarkImage} alt={brand.siteName} width={960} height={234} sizes="(max-width: 1024px) 184px, 16vw" className="h-auto w-[var(--logo-width-small)]" />
            </Link>
            <p className="text-base mt-4 max-w-[24ch] lg:mx-0 leading-relaxed text-on-dark">{footer.paragraph}</p>
            {social.length > 0 && (
              <div className="mt-4 flex gap-3">
                {social.map((link) => (
                  <a
                    key={link.name}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${brand.siteName} on ${link.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-gold text-white transition-colors hover:bg-gold hover:text-forest"
                  >
                    <SocialIcon name={link.name} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <LinkColumn title={footer.linksTitle} links={footer.links} />

          <div className="order-last col-span-2 lg:order-none lg:col-span-1 lg:border-l lg:border-white/15 lg:pl-10">
            <h2 className="mb-2 text-base font-bold text-gold-light">{footer.supportTitle}</h2>
            <ul className="space-y-1 text-base text-on-dark">
              <li>
                <a href={telLink(contact.phone)} className="flex min-h-10 items-center gap-3 hover:text-gold-light">
                  <Phone className="h-[18px] w-[18px] shrink-0 text-gold" /> {contact.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${contact.email}`} className="flex min-h-10 items-center gap-3 break-all hover:text-gold-light">
                  <Mail className="h-[18px] w-[18px] shrink-0 text-gold" /> {contact.email}
                </a>
              </li>
              <li className="flex gap-3 pt-2">
                <MapPin className="h-[18px] w-[18px] shrink-0 translate-y-1 text-gold" /> {contactAddress(contact)}
              </li>
            </ul>
          </div>

          <LinkColumn title={footer.policiesTitle} links={footer.policyLinks} />
        </div>
        <p className="mt-9 !max-w-none border-t border-white/15 pt-5 text-center text-sm text-on-dark-muted">
          © {new Date().getFullYear()} {brand.siteName}. {footer.copyright}
        </p>
      </div>
    </footer>
  )
}
