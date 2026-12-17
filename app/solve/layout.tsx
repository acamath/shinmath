import type { Metadata } from 'next';
import Header from '../header';

export const metadata: Metadata = {
  title: { default: '신수학 문제풀이', template: '%s · 신수학 문제풀이' },
  manifest: '/solve/manifest.webmanifest',
  appleWebApp: { capable: true, title: '신수학 문제풀이' },
  robots: { index: false, follow: false },
};

export default function SolveLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="wrap wide">
      <Header home />
      {children}
    </main>
  );
}
