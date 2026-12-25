import type { MetadataRoute } from 'next'
import { getSite } from '@/lib/site'

export const dynamic = 'force-dynamic'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { brand, seo } = await getSite()
  return {
    name: seo.shareTitle,
    short_name: brand.siteName,
    description: seo.shareDescription,
    start_url: '/',
    display: 'standalone',
    background_color: '#FAFAF2',
    theme_color: '#0B3D0B',
    lang: 'en-IN',
    icons: [
      { src: '/images/safa/icon-app.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/images/safa/icon-app.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
