import { PolicyPage } from '@/components/storefront/InfoPage'
import { pageMetadata } from '@/lib/site'

export const generateMetadata = () => pageMetadata('refundPolicy', '/refund-policy')

export default function RefundPolicyPage() {
  return <PolicyPage section="refundPolicy" />
}
