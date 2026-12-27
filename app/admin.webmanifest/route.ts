// 관리자 홈 화면 아이콘. /admin 아래에 두면 로그인 화면으로 넘어가 버려서(브라우저는 쿠키 없이 읽음) 밖에 둠
export function GET() {
  return Response.json({
    id: '/admin',
    name: '신수학 관리자',
    short_name: '신수학 관리자',
    start_url: '/admin',
    scope: '/admin',
    display: 'standalone',
    background_color: '#faf9fc',
    theme_color: '#4a2391',
    lang: 'ko',
    icons: [
      { src: '/icons/admin-192', sizes: '192x192', type: 'image/png' },
      { src: '/icons/admin-512', sizes: '512x512', type: 'image/png' },
      { src: '/icons/admin-512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, { headers: { 'content-type': 'application/manifest+json' } });
}
