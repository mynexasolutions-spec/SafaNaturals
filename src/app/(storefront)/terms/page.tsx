import type { Metadata } from 'next'
import { PolicyPage } from '@/components/storefront/InfoPage'

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'The terms that apply when you use the SAFA Naturals website or place an order.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms &"
      accent="Conditions"
      intro="The terms that apply when you use this website or place an order."
      sections={[
        { heading: 'Using this website', paragraphs: ['By visiting this website or placing an order with SAFA Naturals, you agree to these terms. If you do not agree with them, please contact us before you order.'] },
        { heading: 'Prices', paragraphs: ['All prices are in Indian Rupees (₹) and include applicable taxes. Prices can change, but the price shown at checkout is the price you pay for that order.'] },
        { heading: 'Orders', paragraphs: ['Orders depend on stock being available. If we cannot fulfil an order you have paid for, we will tell you and refund you in full.'] },
        { heading: 'Product information', paragraphs: ['Seeds are a natural product, so colour and size can vary a little from the photos. Always read the pouch label for ingredients, allergens and the best-before date. Information on this website is general and is not medical advice.'] },
        { heading: 'Shipping, returns and refunds', paragraphs: ['Our Shipping Policy and our Return & Refund Policy are part of these terms.'] },
        { heading: 'Your account', paragraphs: ['Keep your password private and tell us if you think someone else is using your account.'] },
      ]}
    />
  )
}
