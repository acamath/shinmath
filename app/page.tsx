import Link from 'next/link';
import Header from './header';

export default function Home() {
  return (
    <main className="wrap">
      <Header />
      <nav className="home-btns">
        <Link className="home-btn" href="/apply">입학 상담 신청</Link>
        <Link className="home-btn" href="/schedule">시간표 · 수강료</Link>
        <Link className="home-btn soft" href="/solve">문제풀이</Link>
      </nav>
    </main>
  );
}
