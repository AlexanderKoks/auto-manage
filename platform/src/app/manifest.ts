import type { MetadataRoute } from 'next'

/** Web app manifest: name and icons when the site is added to a phone home screen. Icons: public/brand (see docs/brand/README.md). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Mila Auto Service',
    short_name: 'Mila Auto',
    start_url: '/',
    display: 'browser',
    background_color: '#000000',
    theme_color: '#000000',
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
