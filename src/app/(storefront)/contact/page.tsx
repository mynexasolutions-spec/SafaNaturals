import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { ContactForm } from '@/components/storefront/ContactForm'
import { PageBody, PageHeader } from '@/components/storefront/InfoPage'
import { SocialIcon } from '@/components/storefront/SocialIcon'
import { getSite, getT, pageMetadata } from '@/lib/site'
import { contactAddress, socialLinks, telLink } from '@/lib/siteContent'

export const generateMetadata = () => pageMetadata('contactPage', '/contact')

export default async function ContactPage() {
  const [{ contact, contactPage }, tx] = await Promise.all([getSite(), getT()])
  const address = contactAddress(contact)
  const social = socialLinks(contact)
  const channels = [
    { Icon: Phone, title: tx('Call us'), text: contact.phone, href: telLink(contact.phone) },
    { Icon: MessageCircle, title: tx('WhatsApp'), text: tx('Chat with our team'), href: `https://wa.me/${contact.whatsappNumber}` },
    { Icon: Mail, title: tx('Email'), text: contact.email, href: `mailto:${contact.email}` },
    { Icon: MapPin, title: tx('Address'), text: address, href: `https://maps.google.com/?q=${encodeURIComponent(address)}` },
    { Icon: Clock, title: tx('Working hours'), text: contact.workingHours, href: null },
  ]

  return (
    <>
      <PageHeader content={contactPage} />
      <PageBody>
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-12">
          <div>
            <ul data-reveal="each" className="space-y-3">
              {channels.map(({ Icon, title, text, href }) => {
                const body = (
                  <>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-rich">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-bold text-forest">{title}</span>
                      <span className="block break-words text-body">{text}</span>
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
            {social.length > 0 && (
              <div className="mt-5 flex gap-3">
                {social.map((link) => (
                  <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.name} className="flex h-11 w-11 items-center justify-center rounded-full bg-forest text-white hover:bg-forest-soft">
                    <SocialIcon name={link.name} />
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
