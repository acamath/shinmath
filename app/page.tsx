import Link from 'next/link';
import Header from './header';

export default function Home() {
  return (
    <main className="wrap">
      <Header />
      <section className="hero">
        <h1>생각하는 힘을 기르는<br />초등 수학, 신수학</h1>
        <p>강의, 개별지도, 수학·과학 독서논술까지 한 수업 안에서.</p>
        <div className="cards">
          <Link className="card primary" href="/apply">
            <h2>입학 상담 신청</h2>
            <p>간단한 질문지를 남겨 주시면 원장이 직접 연락드립니다.</p>
          </Link>
          <Link className="card" href="/solve">
            <h2>신수학 문제풀이</h2>
            <p>선생님께 받은 번호로 들어와 문제를 풀어요.</p>
          </Link>
        </div>
      </section>
    </main>
  );
}
