import { Leaf, ShieldCheck, Truck } from 'lucide-react'
import { getShippingConfig } from '@/actions/shipping'
import { shippingCopy } from '@/lib/shippingText'
import { withDraftRows } from '@/lib/preview'
import { getAnnouncement } from '@/actions/admin/announcements'
import { AnnouncementMobileSlider } from './AnnouncementMobileSlider'

interface AnnouncementRecord {
  id?: string
  message: string
  is_active: boolean
  [key: string]: unknown
}

export async function AnnouncementBar() {
  const [saved, shipping] = await Promise.all([getAnnouncement() as Promise<AnnouncementRecord | null>, getShippingConfig()])
  const [announcement] = await withDraftRows<AnnouncementRecord>('announcements', saved ? [saved] : [])

  // Switched off in Admin > Announcements
  if (announcement && (!announcement.is_active || !announcement.message)) return null

  const message = announcement?.message ?? `100% Natural & Pure | ${shippingCopy(shipping).acrossIndia} | Secure & Safe Checkout`

  // The message is split on '•' or '|' into separate points
  const parts = message
    .split(/[•|]/)
    .map((part) => part.trim())
    .filter(Boolean)

  return (
    <div className="relative z-40 bg-forest-deep px-2 py-2 text-on-dark">
      <AnnouncementMobileSlider slides={parts} />
      <ul className="hidden items-center justify-center text-sm font-medium sm:flex">
        {parts.map((part, i) => {
          const Icon = /shipping|delivery/i.test(part) ? Truck : /secure|safe|payment/i.test(part) ? ShieldCheck : Leaf
          return (
            <li key={`${part}-${i}`} className={`flex items-center gap-2 px-6 lg:px-10 ${i > 0 ? 'border-l border-white/25' : ''}`}>
              <Icon className="h-4 w-4 text-gold" />
              {part}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
