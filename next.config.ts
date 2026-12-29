import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  // 12월 무료수업 신청은 끝남(12/29 마감). 학부모에게 보냈던 예전 신청 링크는 첫 화면으로.
  // /free/check(본인 신청 확인·변경)는 그대로 열림. 무료수업을 다시 열 때는 이 줄을 지우면 됨
  redirects: async () => [{ source: '/free', destination: '/', permanent: false }],
};
export default nextConfig;
