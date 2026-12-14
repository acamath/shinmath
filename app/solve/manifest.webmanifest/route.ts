export function GET() {
  return Response.json({
    name: '신수학 문제풀이',
    short_name: '신수학 풀이',
    start_url: '/solve',
    scope: '/solve',
    display: 'standalone',
    background_color: '#faf9fc',
    theme_color: '#4a2391',
    lang: 'ko',
    icons: [
      { src: '/icons/192', sizes: '192x192', type: 'image/png' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png' },
    ],
  }, { headers: { 'content-type': 'application/manifest+json' } });
}
