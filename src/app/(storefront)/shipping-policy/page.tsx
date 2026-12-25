import type { Metadata } from 'next'
import { getShippingConfig } from '@/actions/shipping'
import { PolicyPage } from '@/components/storefront/InfoPage'
import { shippingCopy } from '@/lib/shippingText'

export const metadata: Metadata = {
  title: 'Shipping Policy',
  description: 'Delivery times, shipping charges and tracking for SAFA NATURALS orders.',
  alternates: { canonical: '/shipping-policy' },
}

export const dynamic = 'force-dynamic'

export default async function ShippingPolicyPage() {
  const config = await getShippingConfig()
  const shipping = shippingCopy(config)

  return (
    <PolicyPage
      title="Shipping"
      accent="Policy"
      intro="Where we deliver, how long it takes and what it costs."
      sections={[
        {
          heading: 'Shipping charges',
          paragraphs: [shipping.freeForAll ? 'Shipping is free on all orders.' : `Shipping is free on orders of ₹${config.free_shipping_threshold} or more. For smaller orders the shipping charge is ₹${config.standard_shipping_cost}. You always see the final amount before you pay.`],
        },
        {
          heading: 'Delivery time',
          points: ['Major cities: usually 2 to 3 business days.', 'Rest of India: usually 3 to 5 business days.', 'Remote areas, public holidays and bad weather can add extra time.'],
        },
        { heading: 'Tracking', paragraphs: ['When your order is shipped, the courier tracking details appear in My Account > Orders.'] },
        { heading: 'Your address', paragraphs: ['Please check your PIN code and mobile number carefully. A wrong address or an unreachable number can cause the parcel to be returned to us.'] },
      ]}
    />
  )
}
