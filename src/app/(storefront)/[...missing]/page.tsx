import { notFound } from 'next/navigation'

/** Sends unknown URLs to the storefront 404, so it keeps the header and footer. */
export default function MissingPage() {
  notFound()
}
