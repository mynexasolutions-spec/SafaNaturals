import type { Metadata } from 'next'
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { ContactForm } from '@/components/storefront/ContactForm'
import { PageBody, PageHeader } from '@/components/storefront/InfoPage'
import { SocialIcon } from '@/components/storefront/SocialIcon'
import { CONTACT, CONTACT_ADDRESS, SOCIAL_LINKS } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Questions about our seeds, your order or bulk buying? Call, WhatsApp or email SAFA Naturals.',
  alternates: { canonical: '/contact' },
}

const CHANNELS = [
  { Icon: Phone, title: 'Call us', text: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/\s/g, '')}` },
  { Icon: MessageCircle, title: 'WhatsApp', text: 'Chat with our team', href: `https://wa.me/${CONTACT.whatsapp}` },
  { Icon: Mail, title: 'Email', text: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { Icon: MapPin, title: 'Address', text: CONTACT_ADDRESS, href: `https://maps.google.com/?q=${encodeURIComponent(CONTACT_ADDRESS)}` },
  { Icon: Clock, title: 'Working hours', text: 'Monday to Saturday, 9 AM to 7 PM', href: null },
]

export default function ContactPage() {
  return (
    <>
      <PageHeader eyebrow="We’re here to help" title="Get in" accent="touch" intro="Ask us about our seeds, your order or bulk buying." />
      <PageBody>
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-12">
          <div>
            <ul data-reveal="each" className="space-y-3">
              {CHANNELS.map(({ Icon, title, text, href }) => {
                const body = (
                  <>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F8E3CC] text-[#5B3A0A]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-bold text-[#1E120D]">{title}</span>
                      <span className="block break-words text-[#4A352B]">{text}</span>
                    </span>
                  </>
                )
                const className = 'flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm'
                return (
                  <li key={title}>
                    {href ? (
                      <a href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={`${className} transition-shadow hover:shadow-lg`}>
                        {body}
                      </a>
                    ) : (
                      <div className={className}>{body}</div>
                    )}
                  </li>
                )
              })}
            </ul>
            {SOCIAL_LINKS.length > 0 && (
              <div className="mt-5 flex gap-3">
                {SOCIAL_LINKS.map((social) => (
                  <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.name} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1E120D] text-white hover:bg-[#3A2015]">
                    <SocialIcon name={social.name} />
                  </a>
                ))}
              </div>
            )}
          </div>
          <ContactForm />
        </div>
      </PageBody>
    </>
  )
}
