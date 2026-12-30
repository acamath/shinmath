import Link from 'next/link';
import Header from '../../header';
import { BOOK_NOTE, courseLines } from '@/lib/enroll';
import { CLASSES } from '@/lib/schedule';

export default async function Done({ searchParams }: { searchParams: Promise<{ w?: string | string[] }> }) {
  const w = ([] as string[]).concat((await searchParams).w ?? []);
  const waiting = courseLines(CLASSES.filter((c) => w.includes(c)));
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">정규수업 신청이 전달되었습니다</h1>
      {waiting.map((c) => (
        <p key={c.course} className="book-note" style={{ textAlign: 'center' }}>{c.name}{c.name.endsWith('반') ? '은' : '는'} 정원이 차서 <b>대기</b>로 신청되었습니다.</p>
      ))}
      <p className="book-note" style={{ textAlign: 'center' }}>{BOOK_NOTE}</p>
      <nav className="home-btns" style={{ marginTop: 32 }}>
        <Link className="home-btn" href="/enroll/check">신청 확인·변경</Link>
        <Link className="home-btn" href="/">처음으로</Link>
      </nav>
    </main>
  );
}
