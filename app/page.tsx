import Link from 'next/link';
import Header from './header';
import FreshStart from './fresh-start';

// 12월 무료수업 기간(12/30까지)에는 무료수업 신청 확인·변경 + 정규수업 신청(시간표·수강료 포함)만 보이고,
// 12/31(한국 시간)부터는 자동으로 원래 첫 화면(입학 상담 신청 · 정규수업 신청 · 문제풀이)으로 바뀜
const FREE_UNTIL = Date.parse('2026-12-31T00:00:00+09:00');
export const revalidate = 300; // 5분마다 다시 확인

export default function Home() {
  if (Date.now() >= FREE_UNTIL) {
    return (
      <main className="wrap">
        <Header />
        <nav className="home-btns">
          <Link className="home-btn" href="/apply">입학 상담 신청</Link>
          <Link className="home-btn" href="/enroll">2027년 정규수업 신청</Link>
          <Link className="home-btn" href="/enroll/check">정규수업 신청 확인·변경</Link>
          <Link className="home-btn soft" href="/solve">문제풀이</Link>
        </nav>
        <FreshStart home />
      </main>
    );
  }
  return (
    <main className="wrap">
      <Header />
      <nav className="home-btns">
        <Link className="home-btn center" href="/free/check">무료수업 신청 확인·변경</Link>
        <Link className="home-btn center" href="/enroll">2027년 정규수업 신청</Link>
        <Link className="home-btn center" href="/enroll/check">정규수업 신청 확인·변경</Link>
      </nav>
      <FreshStart home />
    </main>
  );
}
