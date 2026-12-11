import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '신수학 Shin Mathematics',
    short_name: '신수학',
    description: '초등 수학 전문 교습소 신수학',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf9fc',
    theme_color: '#4a2391',
    lang: 'ko',
    icons: [
      { src: '/icons/192', sizes: '192x192', type: 'image/png' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
