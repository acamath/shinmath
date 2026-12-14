import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { GRADES } from '@/lib/questions';
import { deleteStudent, overrideAttempt, updateStudent } from '../actions';

const fmt = (d: string) => new Date(d).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function StudentDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ s?: string }> }) {
  const { id } = await params;
  const { s } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const { data: st } = await supabase.from('students').select('*').eq('id', id).maybeSingle();
  if (!st) notFound();
  const { data: sessions } = await supabase.from('solve_sessions').select('*').eq('student_id', id).order('started_at', { ascending: false }).limit(100);
  const cur = s ? (sessions ?? []).find((x) => x.id === s) : null;
  const { data: atts } = cur ? await supabase.from('attempts').select('*').eq('session_id', cur.id) : { data: null };
  const amap = new Map((atts ?? []).map((a) => [a.problem_id, a]));
  return (
    <>
      <p><Link href="/admin/students">← 학생 목록</Link></p>
      <h1 className="page">{st.name} <span className="muted">({st.grade} · 번호 {st.pin})</span></h1>
      <form action={updateStudent} className="panel">
        <input type="hidden" name="id" value={st.id} />
        <div className="row">
          <input name="name" defaultValue={st.name} style={{ flex: 1 }} />
          <select name="grade" defaultValue={st.grade} style={{ width: 'auto' }}>{GRADES.map((g) => <option key={g}>{g}</option>)}</select>
          <button className="btn small">저장</button>
        </div>
      </form>

      <h2 className="sec">풀이 기록</h2>
      <table className="table">
        <thead><tr><th>시작</th><th>숙제</th><th>점수</th><th /></tr></thead>
        <tbody>
          {(sessions ?? []).map((x) => (
            <tr key={x.id}>
              <td>{fmt(x.started_at)}</td><td>{x.title}</td>
              <td>{x.finished_at ? `${x.correct}/${x.total}` : '푸는 중'}</td>
              <td><Link href={`/admin/students/${id}?s=${x.id}`}>문제별 보기</Link></td>
            </tr>
          ))}
        </tbody>
      </table>

      {cur && (
        <>
          <h2 className="sec">{cur.title}</h2>
          <div className="attempt-list">
            {(cur.problem_ids as string[]).map((pid, k) => {
              const a = amap.get(pid);
              return (
                <div key={pid} className={`attempt ${a ? (a.correct ? 'ok' : 'no') : ''}`}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <b>{k + 1}번 {a ? (a.correct ? '○' : '×') : '안 풂'} {a?.mode === 'admin' ? '(원장 수정)' : ''}</b>
                    {a && (
                      <form action={overrideAttempt} className="row" style={{ gap: 6 }}>
                        <input type="hidden" name="id" value={a.id} /><input type="hidden" name="sid" value={cur.id} /><input type="hidden" name="student" value={id} />
                        <button className="btn ghost small" name="correct" value={a.correct ? 'false' : 'true'}>{a.correct ? '틀림으로' : '맞음으로'} 바꾸기</button>
                      </form>
                    )}
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/solve/img/${encodeURIComponent(pid)}?k=a`} alt={`${k + 1}번 정답`} loading="lazy" />
                  {a?.given && <p className="muted">학생 답: {JSON.stringify(a.given.blanks ?? a.given.choice ?? a.given.pairs ?? a.given.self)}</p>}
                </div>
              );
            })}
          </div>
        </>
      )}

      <form action={deleteStudent} style={{ marginTop: 40 }}>
        <input type="hidden" name="id" value={st.id} />
        <button className="btn ghost small" style={{ color: 'var(--danger)' }}>이 학생과 기록 모두 삭제</button>
      </form>
    </>
  );
}
