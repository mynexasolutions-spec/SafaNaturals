import Link from 'next/link'
import Image from 'next/image'
import { Mail, MapPin, Phone } from 'lucide-react'
import { ASSETS } from '@/constants/assets'
import { CONTACT, CONTACT_ADDRESS, SITE_NAME, SOCIAL_LINKS } from '@/lib/seo'
import { SocialIcon } from './SocialIcon'
import { LeafBranch } from './SectionBits'

const QUICK_LINKS = [
  ['Home', '/'],
  ['Shop', '/shop'],
  ['About Us', '/about'],
  ['Benefits', '/benefits'],
  ['Recipes', '/recipes'],
  ['Blog', '/blog'],
  ['Contact', '/contact'],
]

const POLICY_LINKS = [
  ['Shipping Policy', '/shipping-policy'],
  ['Return & Refund Policy', '/refund-policy'],
  ['Privacy Policy', '/privacy'],
  ['Terms & Conditions', '/terms'],
]

const linkClass = 'inline-block py-1.5 text-base text-[#EBDDD0] transition-colors hover:text-[#F2C56B]'

function LinkColumn({ title, links }: { title: string; links: string[][] }) {
  return (
    <div className="lg:border-l lg:border-white/15 lg:pl-10">
      <h2 className="mb-2 text-base font-bold text-[#F2C56B]">{title}</h2>
      <ul>
        {links.map(([name, href]) => (
          <li key={href}>
            <Link href={href} className={linkClass}>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden rounded-t-[2rem] bg-[#1E120D] pb-28 pt-10 text-white lg:pb-6 lg:pt-14">
      <LeafBranch className="-right-8 bottom-16 hidden w-44 rotate-90 opacity-80 lg:block" />
      <div className="relative container-main">
        <div className="grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-[1.2fr_0.8fr_1.3fr_1fr]">
          <div className="col-span-2 flex flex-col items-center text-center lg:col-span-1 lg:-translate-x-[var(--logo-shift)] lg:items-start lg:text-left">
            <Link href="/" aria-label={`${SITE_NAME} home`}>
              <Image src={ASSETS.logoLight} alt={SITE_NAME} width={210} height={73} className="h-auto w-[210px]" />
            </Link>
            <p className="text-base mt-4 max-w-[24ch] lg:mx-0 leading-relaxed text-[#EBDDD0]">Premium Edible Seeds for a Healthier You</p>
            {SOCIAL_LINKS.length > 0 && (
              <div className="mt-4 flex gap-3">
                {SOCIAL_LINKS.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${SITE_NAME} on ${social.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E9A93A] text-white transition-colors hover:bg-[#E9A93A] hover:text-[#1E120D]"
                  >
                    <SocialIcon name={social.name} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <LinkColumn title="Quick Links" links={QUICK_LINKS} />

          <div className="order-last col-span-2 lg:order-none lg:col-span-1 lg:border-l lg:border-white/15 lg:pl-10">
            <h2 className="mb-2 text-base font-bold text-[#F2C56B]">Customer Support</h2>
            <ul className="space-y-1 text-base text-[#EBDDD0]">
              <li>
                <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`} className="flex min-h-10 items-center gap-3 hover:text-[#F2C56B]">
                  <Phone className="h-[18px] w-[18px] shrink-0 text-[#E9A93A]" /> {CONTACT.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT.email}`} className="flex min-h-10 items-center gap-3 break-all hover:text-[#F2C56B]">
                  <Mail className="h-[18px] w-[18px] shrink-0 text-[#E9A93A]" /> {CONTACT.email}
                </a>
              </li>
              <li className="flex gap-3 pt-2">
                <MapPin className="h-[18px] w-[18px] shrink-0 translate-y-1 text-[#E9A93A]" /> {CONTACT_ADDRESS}
              </li>
            </ul>
          </div>

          <LinkColumn title="Our Policies" links={POLICY_LINKS} />
        </div>
        <p className="mt-9 !max-w-none border-t border-white/15 pt-5 text-center text-sm text-[#CDBBAC]">
          © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
