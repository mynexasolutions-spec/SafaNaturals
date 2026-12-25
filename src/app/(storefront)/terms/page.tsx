import { PolicyPage } from '@/components/storefront/InfoPage'
import { pageMetadata } from '@/lib/site'

export const generateMetadata = () => pageMetadata('terms', '/terms')

export default function TermsPage() {
  return <PolicyPage section="terms" />
}
