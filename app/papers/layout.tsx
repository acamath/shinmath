import type { Metadata } from 'next';
import Header, { HomeFoot } from '../header';

export const metadata: Metadata = { title: '아이 풀이 보기', robots: { index: false, follow: false } };

export default function PapersLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="wrap">
      <Header />
      {children}
      <HomeFoot />
    </main>
  );
}
