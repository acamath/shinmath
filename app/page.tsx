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
          <div className="card disabled" aria-disabled="true">
            <h2>재원생 · 학부모</h2>
            <p>출결, 학습 현황, 셀프테스트 결과 보기 (준비 중)</p>
          </div>
        </div>
      </section>
    </main>
  );
}
