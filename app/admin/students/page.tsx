import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import NewStudent from './new-form';
import { resetPin, toggleActive } from './actions';

const pct = (c: number, n: number) => (n ? `${Math.round((c / n) * 100)}%` : '-');
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }) : '-');

export default async function Students() {
  const { supabase } = (await requireAdmin())!;
  const { data: rows, error } = await supabase.from('student_stats').select('*').order('grade').order('name');
  return (
    <>
      <h1 className="page">학생</h1>
      <NewStudent />
      {error && <p className="error">불러오기 실패: {error.message} (Supabase에 문제풀이 SQL을 실행했는지 확인해 주세요)</p>}
      <table className="table" style={{ marginTop: 20 }}>
        <thead><tr><th>이름</th><th>학년</th><th>번호</th><th>푼 문제</th><th>정답률</th><th>최근</th><th /></tr></thead>
        <tbody>
          {(rows ?? []).map((r) => (
            <tr key={r.id} style={{ opacity: r.active ? 1 : 0.5 }}>
              <td><Link href={`/admin/students/${r.id}`}>{r.name}</Link></td>
              <td>{r.grade}</td>
              <td style={{ fontFamily: 'monospace', fontSize: 15 }}>{r.pin}</td>
              <td>{r.attempts}</td>
              <td>{pct(r.correct, r.attempts)}</td>
              <td>{fmt(r.last_at)}</td>
              <td>
                <div className="row" style={{ gap: 6 }}>
                  <form action={resetPin}><input type="hidden" name="id" value={r.id} /><button className="btn ghost small">번호 새로</button></form>
                  <form action={toggleActive}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="active" value={String(r.active)} /><button className="btn ghost small">{r.active ? '중지' : '다시 사용'}</button></form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
