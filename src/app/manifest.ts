import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SAFA Naturals — Premium Edible Seeds',
    short_name: 'SAFA Naturals',
    description: 'Premium pumpkin, chia and sunflower seeds, delivered across India.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FDF6EF',
    theme_color: '#1E120D',
    lang: 'en-IN',
    icons: [
      { src: '/images/safa/icon-app.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/images/safa/icon-app.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
