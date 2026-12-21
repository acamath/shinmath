import Link from 'next/link';
import Header, { HomeFoot } from '../../header';
import FreshStart from '../../fresh-start';

export default function Done() {
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">무료수업 신청이 저장되었습니다</h1>
      <p><Link href="/free/check">신청 시간 확인·변경</Link></p>
      <HomeFoot />
      <FreshStart />
    </main>
  );
}
