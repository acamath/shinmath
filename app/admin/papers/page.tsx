import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { dayText, PAPER_COLS, paperTitle, type Paper } from '@/lib/papers';
import { disconnectPcs } from './actions';

const md = (d: string) => new Date(d).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' });

/** 지금 학부모에게 보이는 풀이. 올리고 내리는 것은 PC의 '신수학 풀이' 프로그램에서 체크로 함 */
export default async function SharedPapers() {
  const { supabase } = (await requireAdmin())!;
  const [{ data, error }, { count }] = await Promise.all([
    supabase.from('paper_shares').select(`${PAPER_COLS}, students(name, grade, parent_pin)`)
      .not('upload', 'is', null).gt('expires_at', new Date().toISOString()).order('day', { ascending: false }).limit(500),
    supabase.from('pc_tokens').select('token_hash', { count: 'exact', head: true }),
  ]);
  const rows = (data ?? []) as unknown as (Paper & { students: { name: string; grade: string; parent_pin: string } })[];
  return (
    <>
      <h1 className="page">공개한 풀이 <span className="muted">({rows.length}건)</span></h1>
      {error && <p className="error">불러오기 실패: {error.message}</p>}
      <table className="table">
        <thead><tr><th>날짜</th><th>학생</th><th>풀이</th><th>쪽</th><th>학부모 번호</th><th>삭제되는 날</th></tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td><Link href={`/papers/${p.id}`}>{dayText(p.day)}</Link></td>
              <td>{p.students.name} <span className="muted">{p.students.grade}</span></td>
              <td>{paperTitle(p)}</td><td>{p.pages}</td><td>{p.students.parent_pin}</td><td>{md(p.expires_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <form action={disconnectPcs} className="row" style={{ marginTop: 24 }}>
        <span className="muted">연결된 PC {count ?? 0}대</span>
        {count ? <button className="btn ghost small">PC 연결 모두 끊기</button> : null}
      </form>
    </>
  );
}
