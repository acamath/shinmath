import Link from 'next/link';
import Header from '../../header';

export default function Done() {
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">신청이 접수되었습니다</h1>
      <p className="lead">소중한 관심 감사합니다. 남겨 주신 연락처로 곧 연락드리겠습니다.</p>
      <Link className="btn ghost" href="/">처음으로</Link>
    </main>
  );
}
