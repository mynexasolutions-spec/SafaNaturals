import { PolicyPage } from '@/components/storefront/InfoPage'
import { pageMetadata } from '@/lib/site'

export const generateMetadata = () => pageMetadata('privacyPolicy', '/privacy')

export default function PrivacyPolicyPage() {
  return <PolicyPage section="privacyPolicy" />
}
