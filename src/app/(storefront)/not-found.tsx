import Link from 'next/link'
import { PageBody, PageHeader } from '@/components/storefront/InfoPage'
import { getSite } from '@/lib/site'

export default async function NotFound() {
  const { notFoundPage } = await getSite()
  return (
    <>
      <PageHeader content={notFoundPage} />
      <PageBody narrow>
        <div className="text-center">
          <Link href={notFoundPage.buttonLink || '/shop'} className="inline-flex h-12 items-center rounded-full bg-forest px-8 font-bold text-white hover:bg-forest-soft">
            {notFoundPage.buttonText}
          </Link>
        </div>
      </PageBody>
    </>
  )
}
