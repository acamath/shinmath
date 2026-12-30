import Link from 'next/link';
import Header from './header';
import FreshStart from './fresh-start';

// 지금은 정규수업 신청과 확인·변경만 보임. 숨겨 둔 버튼을 다시 보이려면 아래에 추가:
//   입학 상담 신청 /apply · 문제풀이 /solve (페이지는 그대로 열림)
export default function Home() {
  return (
    <main className="wrap">
      <Header />
      <nav className="home-btns">
        <Link className="home-btn center" href="/enroll">2027년 정규수업 신청</Link>
        <Link className="home-btn center" href="/enroll/check">정규수업 신청 확인·변경</Link>
      </nav>
      <FreshStart home />
    </main>
  );
}
