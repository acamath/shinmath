import Link from 'next/link';
import Header from './header';

// 12월 무료수업 기간에는 다른 버튼을 숨겨 둠 (주소로 들어가면 그대로 열림)
// 되돌릴 때: 입학 상담 신청 /apply, 시간표 및 수업료 /schedule, 문제풀이 /solve 버튼을 다시 넣기
export default function Home() {
  return (
    <main className="wrap">
      <Header />
      <nav className="home-btns">
        <Link className="home-btn" href="/free">12월 무료수업 신청</Link>
      </nav>
    </main>
  );
}
