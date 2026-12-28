import Link from 'next/link';
import { getChildren } from '@/lib/parent-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { dayText, KEEP_DAYS, PAPER_COLS, paperTitle, type Paper } from '@/lib/papers';
import ParentPin from './pin-form';
import { parentLogout } from './actions';

export const dynamic = 'force-dynamic';

export default async function Papers() {
  const kids = await getChildren();
  if (!kids) return <ParentPin />;
  const { data, error } = await supabaseAdmin().from('paper_shares').select(PAPER_COLS)
    .in('student_id', kids.map((k) => k.id)).not('upload', 'is', null).gt('expires_at', new Date().toISOString())
    .order('day', { ascending: false }).order('published_at', { ascending: false });
  const rows = (data ?? []) as Paper[];
  return (
    <>
      {kids.map((k) => {
        const mine = rows.filter((r) => r.student_id === k.id);
        return (
          <section key={k.id} className="papers">
            <p className="sentence"><span className="tok">{k.name}</span> 학생의 풀이</p>
            {error ? <p className="error">불러오지 못했습니다. 잠시 후 다시 열어 주세요.</p>
              : mine.length === 0 && <p className="muted">지금 올라온 풀이가 없습니다.</p>}
            <div className="cards">
              {mine.map((p) => (
                <Link key={p.id} href={`/papers/${p.id}`} className="card hw">
                  <div><h2>{dayText(p.day)}</h2><p>{paperTitle(p)}</p></div>
                  <span className="muted" style={{ whiteSpace: 'nowrap' }}>{p.pages}쪽</span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      <p style={{ margin: '20px 0 0', fontSize: 15 }}>풀이는 올린 날부터 {KEEP_DAYS / 7}주 뒤 이 화면에서 삭제됩니다.</p>
      <form action={parentLogout} style={{ marginTop: 24 }}><button className="btn ghost small">나가기</button></form>
    </>
  );
}
