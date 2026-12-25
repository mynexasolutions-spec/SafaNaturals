import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SAFA NATURALS — Premium Edible Seeds',
    short_name: 'SAFA NATURALS',
    description: 'Premium pumpkin, chia and sunflower seeds, delivered across India.',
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
