import Link from 'next/link';
import { openFile } from '@/lib/parent-page';
import { dayText, fileLabel } from '@/lib/student-page';
import Pages from './pages';

export const dynamic = 'force-dynamic';

/** 답안지를 내려받지 않고 쪽을 세로로 이어 보기 */
export default async function FileView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await openFile(id);
  if (!f) return <p className="muted">볼 수 없는 답안지입니다. <Link href="/my">학생 페이지로</Link></p>;
  return (
    <>
      {!f.admin && <p><Link href="/my">← 학생 페이지</Link></p>}
      <h1 className="page">{f.name} {fileLabel(f.file)}</h1>
      <p className="muted" style={{ textAlign: 'center' }}>{dayText(f.day)}</p>
      <Pages src={`/my/file/${id}`} pdf={f.file.endsWith('.pdf')} />
    </>
  );
}
