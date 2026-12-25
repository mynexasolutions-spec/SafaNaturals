import { PolicyPage } from '@/components/storefront/InfoPage'
import { pageMetadata } from '@/lib/site'

export const generateMetadata = () => pageMetadata('shippingPolicy', '/shipping-policy')

export default function ShippingPolicyPage() {
  return <PolicyPage section="shippingPolicy" />
}
