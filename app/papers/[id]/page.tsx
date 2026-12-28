import Link from 'next/link';
import { redirect } from 'next/navigation';
import { findPaper } from '../access';
import { dayText, paperTitle } from '@/lib/papers';

export const dynamic = 'force-dynamic';

export default async function PaperView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await findPaper(id);
  if (!p) redirect('/papers');
  return (
    <>
      <p style={{ margin: '0 0 10px' }}><Link href="/papers">← 목록</Link></p>
      <h1 className="page" style={{ textAlign: 'left', margin: 0 }}>{dayText(p.day)}</h1>
      <p className="muted" style={{ margin: '4px 0 14px' }}>{paperTitle(p)} · {p.pages}쪽</p>
      <div className="paper-pages">
        {Array.from({ length: p.pages }, (_, i) => (
          // 누르면 크게 볼 수 있게 그림만 따로 엶
          <a key={i} href={`/papers/img/${p.id}/${i + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/papers/img/${p.id}/${i + 1}`} alt={`${i + 1}쪽`} width={1240} height={1754} loading={i ? 'lazy' : 'eager'} />
          </a>
        ))}
      </div>
    </>
  );
}
