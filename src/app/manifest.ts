import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kavi Thuraiyur Crackers',
    short_name: 'KTC',
    description: 'Sivakasi crackers price list and enquiry',
    start_url: '/',
    display: 'standalone',
    background_color: '#FDF8F0',
    theme_color: '#7A1522',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
