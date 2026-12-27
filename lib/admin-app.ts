import type { Metadata } from 'next';

/** 관리자 화면·로그인 화면 공통: 홈 화면에 추가하면 첫 화면이 아니라 /admin 이 열리는 관리자 아이콘 */
export const adminApp: Metadata = {
  manifest: '/admin.webmanifest',
  appleWebApp: { capable: true, title: '신수학 관리자', statusBarStyle: 'default' },
  icons: { apple: { url: '/icons/admin-180', sizes: '180x180', type: 'image/png' } },
  robots: { index: false, follow: false },
};
