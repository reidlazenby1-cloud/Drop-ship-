import type { MetadataRoute } from 'next'
import { brand } from '@/config/brand'

/** Installable PWA: opens straight into Discover (signed-out visitors land on sign-in). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: `${brand.name}: ${brand.tagline.replace(/\.$/, '')}`,
    short_name: brand.name,
    description: brand.description,
    lang: 'en-US',
    dir: 'ltr',
    start_url: '/discover',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: brand.themeColor,
    theme_color: brand.themeColor,
    categories: ['lifestyle', 'social', 'health'],
    prefer_related_applications: false,
    launch_handler: { client_mode: ['navigate-existing', 'auto'] },
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      {
        name: 'Discover',
        description: 'People on the same page as you',
        url: '/discover',
        icons: [{ src: '/icons/shortcut-discover.png', sizes: '96x96', type: 'image/png' }],
      },
      {
        name: 'Likes',
        description: 'Who likes you',
        url: '/likes',
        icons: [{ src: '/icons/shortcut-likes.png', sizes: '96x96', type: 'image/png' }],
      },
      {
        name: 'Matches',
        description: 'Your matches and messages',
        url: '/matches',
        icons: [{ src: '/icons/shortcut-matches.png', sizes: '96x96', type: 'image/png' }],
      },
    ],
  }
}
