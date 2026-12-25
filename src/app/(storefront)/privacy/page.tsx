import type { Metadata } from 'next'
import { PolicyPage } from '@/components/storefront/InfoPage'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What personal information SAFA NATURALS collects, why we need it and how it is protected.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPolicyPage() {
  return (
    <PolicyPage
      title="Privacy"
      accent="Policy"
      intro="What we collect, why we need it and how we look after it."
      sections={[
        {
          heading: 'Information we collect',
          points: ['Your name, mobile number, email and delivery address, so that we can deliver your order.', 'Your order history and saved addresses, if you create an account.', 'Your email address, if you subscribe to our newsletter.', 'Anything you send us through the contact form.'],
        },
        { heading: 'How we use it', paragraphs: ['We use your information to process orders, deliver parcels, answer your questions and, if you subscribe, send you updates. We do not sell or rent your personal information.', 'We share only what is needed with the services that help us run the store, such as courier, payment, email and hosting providers.'] },
        { heading: 'Payments', paragraphs: ['Online payments are processed by Razorpay. We do not store your card number, CVV, UPI PIN or net banking password.'] },
        { heading: 'Cookies', paragraphs: ['We use cookies to keep you signed in and to remember your cart. Your wishlist is saved in your own browser.'] },
        { heading: 'Your choices', paragraphs: ['You can ask us to show, correct or delete the personal information we hold about you. Contact us using the details below.'] },
      ]}
    />
  )
}
