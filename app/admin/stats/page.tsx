import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';

const pct = (c: number, n: number) => (n ? Math.round((c / n) * 100) : 0);

export default async function Stats() {
  const { supabase } = (await requireAdmin())!;
  const [{ data: st }, { data: miss }, { data: ses }] = await Promise.all([
    supabase.from('student_stats').select('*').order('grade').order('name'),
    supabase.from('problem_stats').select('*').gt('wrong', 0).order('wrong', { ascending: false }).limit(24),
    supabase.from('solve_sessions').select('id', { count: 'exact', head: true }).not('finished_at', 'is', null),
  ]);
  const totalA = (st ?? []).reduce((a, s) => a + s.attempts, 0);
  const totalC = (st ?? []).reduce((a, s) => a + s.correct, 0);
  return (
    <>
      <h1 className="page">통계</h1>
      <div className="stat-tiles">
        <div><small>학생</small><b>{st?.length ?? 0}</b></div>
        <div><small>푼 문제</small><b>{totalA}</b></div>
        <div><small>전체 정답률</small><b>{pct(totalC, totalA)}%</b></div>
        <div><small>끝낸 숙제</small><b>{(ses as unknown as { count?: number })?.count ?? '-'}</b></div>
      </div>

      <h2 className="sec">학생별</h2>
      <table className="table">
        <thead><tr><th>학생</th><th>학년</th><th>푼 문제</th><th>정답률</th></tr></thead>
        <tbody>
          {(st ?? []).map((s) => (
            <tr key={s.id}>
              <td><Link href={`/admin/students/${s.id}`}>{s.name}</Link></td><td>{s.grade}</td><td>{s.attempts}</td>
              <td><div className="bar"><span style={{ width: `${pct(s.correct, s.attempts)}%` }} /><em>{s.attempts ? `${pct(s.correct, s.attempts)}%` : '-'}</em></div></td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="sec">많이 틀린 문제</h2>
      {!miss?.length && <p className="muted">아직 기록이 없어요.</p>}
      <div className="attempt-list">
        {(miss ?? []).map((m) => (
          <div key={m.id} className="attempt no">
            <b>{m.grade}-{m.term} {m.unit} {m.round}회 {m.no}번 · {m.wrong}/{m.attempts}명 틀림</b>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/solve/img/${encodeURIComponent(m.id)}?k=a`} alt="" loading="lazy" />
          </div>
        ))}
      </div>
    </>
  );
}
