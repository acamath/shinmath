import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '신수학 Shin Mathematics',
    short_name: '신수학',
    description: '초등 수학 전문 교습소 신수학',
    start_url: '/',
    display: 'standalone',
    background_color: '#f7f5f0',
    theme_color: '#1f3a5f',
    lang: 'ko',
    icons: [
      { src: '/icons/192', sizes: '192x192', type: 'image/png' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
