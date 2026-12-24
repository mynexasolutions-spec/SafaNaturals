import type { Metadata } from 'next'
import { PolicyPage } from '@/components/storefront/InfoPage'

export const metadata: Metadata = {
  title: 'Return & Refund Policy',
  description: 'When you can get a free replacement or full refund from SAFA Naturals, and how to claim it.',
  alternates: { canonical: '/refund-policy' },
}

export default function RefundPolicyPage() {
  return (
    <PolicyPage
      title="Return & Refund"
      accent="Policy"
      intro="If something is wrong with your order, we will put it right."
      sections={[
        {
          heading: 'When we replace or refund',
          paragraphs: ['You get a free replacement or a full refund if:'],
          points: ['The parcel or pouch arrived torn, leaking or damaged.', 'The seal was broken before delivery.', 'You received the wrong product or pack size.'],
        },
        { heading: 'What we cannot take back', paragraphs: ['Our seeds are food products, so opened pouches cannot be returned for a change of mind.'] },
        { heading: 'How to claim', paragraphs: ['WhatsApp or email us your order number and photos within 48 hours of delivery.', 'Once we have verified the claim, we send the replacement within 24 hours, or refund your original payment method within 3 to 5 business days.'] },
      ]}
    />
  )
}
