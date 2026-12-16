import Link from 'next/link';
import Header from '../../header';

export default function Done() {
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">입학 상담 신청이 전달되었습니다</h1>
      <nav className="home-btns" style={{ marginTop: 32 }}>
        <Link className="home-btn" href="/">처음으로</Link>
      </nav>
    </main>
  );
}
