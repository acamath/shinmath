import Link from 'next/link';
import Header from './header';
import FreshStart from './fresh-start';

// 12월 무료수업 기간(12/30까지)에는 무료수업 버튼 + 2027년 1월 시간표·정규수업 신청만 보이고,
// 12/31(한국 시간)부터는 자동으로 원래 첫 화면(입학 상담 신청 · 시간표 및 수업료 · 정규수업 신청 · 문제풀이 · 아이 풀이 보기)으로 바뀜
const FREE_UNTIL = Date.parse('2026-12-31T00:00:00+09:00');
export const revalidate = 300; // 5분마다 다시 확인

export default function Home() {
  if (Date.now() >= FREE_UNTIL) {
    return (
      <main className="wrap">
        <Header />
        <nav className="home-btns">
          <Link className="home-btn" href="/apply">입학 상담 신청</Link>
          <Link className="home-btn" href="/schedule">시간표 및 수업료</Link>
          <Link className="home-btn" href="/enroll">정규수업 신청</Link>
          <Link className="home-btn" href="/enroll/check">정규수업 신청 확인·변경</Link>
          <Link className="home-btn soft" href="/solve">문제풀이</Link>
          <Link className="home-btn" href="/papers">아이 풀이 보기</Link>
        </nav>
        <FreshStart home />
      </main>
    );
  }
  return (
    <main className="wrap">
      <Header />
      <nav className="home-btns">
        <Link className="home-btn center" href="/free">12월 무료수업 신청</Link>
        <Link className="home-btn center" href="/free/check">무료수업 신청 확인·변경</Link>
        <Link className="home-btn center" href="/schedule">2027년 1월 시간표</Link>
        <Link className="home-btn center" href="/enroll">정규수업 신청</Link>
        <Link className="home-btn center" href="/enroll/check">정규수업 신청 확인·변경</Link>
      </nav>
      <div className="free-note">
        <p>12월이 얼마 남지 않아, 며칠간 무료 수업을 열려고 합니다.</p>
        <ul>
          <li><b>날짜</b> 12월 22일(화), 23일(수), 28일(월), 29일(화), 30일(수)</li>
          <li><b>시간</b> 오후 2시~6시 중 원하시는 시간에 시작 (마지막 수업 종료 시간은 6시 30분)</li>
          <li><b>수업</b> 하루에 30분 또는 1시간 신청 가능</li>
        </ul>
        <p>하루만, 여러 날, 또는 5일 모두 신청하셔도 됩니다.</p>
      </div>
      <FreshStart home />
    </main>
  );
}
