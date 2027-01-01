import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  // 12월 무료수업은 끝나서 학부모 페이지(/free, /free/check)를 모두 닫음. 예전에 보낸 링크는 첫 화면으로.
  // 다시 열 때는 git 기록에서 app/free 를 되살리고 이 줄과 supabase/schema14-free-close.sql 을 되돌리면 됨
  redirects: async () => [{ source: '/free/:path*', destination: '/', permanent: false }],
};
export default nextConfig;
