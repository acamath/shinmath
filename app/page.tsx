import Link from 'next/link';
import Header from './header';
import FreshStart from './fresh-start';

// 12월 무료수업 기간에는 다른 버튼을 숨겨 둠 (주소로 들어가면 그대로 열림)
// 되돌릴 때: 입학 상담 신청 /apply, 시간표 및 수업료 /schedule, 문제풀이 /solve 버튼을 다시 넣기
export default function Home() {
  return (
    <main className="wrap">
      <Header />
      <nav className="home-btns">
        <Link className="home-btn center" href="/free">12월 무료수업 신청</Link>
        <Link className="home-btn center" href="/free/check">무료수업 신청 확인·변경</Link>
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
