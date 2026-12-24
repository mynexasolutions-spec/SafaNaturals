import Link from 'next/link'
import { PageBody, PageHeader } from '@/components/storefront/InfoPage'

export default function NotFound() {
  return (
    <>
      <PageHeader eyebrow="Error 404" title="Page" accent="not found" intro="This page has moved or does not exist." />
      <PageBody narrow>
        <div className="text-center">
          <Link href="/shop" className="inline-flex h-12 items-center rounded-full bg-[#1E120D] px-8 font-bold text-white hover:bg-[#3A2015]">
            Shop all seeds
          </Link>
        </div>
      </PageBody>
    </>
  )
}
