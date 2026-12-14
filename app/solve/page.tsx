import { getStudent } from '@/lib/student-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import PinForm from './pin-form';
import { logout, startAssignment } from './actions';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

const fmt = (d: string) => new Date(d).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' });

export default async function SolveHome() {
  const st = await getStudent();
  if (!st) return <PinForm />;
  const db = supabaseAdmin();
  const [{ data: asg }, { data: ses }] = await Promise.all([
    db.from('assignments').select('id, title, problem_ids, created_at, due_date').eq('student_id', st.id).order('created_at', { ascending: false }).limit(100),
    db.from('solve_sessions').select('id, assignment_id, title, finished_at, correct, total, started_at').eq('student_id', st.id).order('started_at', { ascending: false }).limit(200),
  ]);
  const byAsg = new Map<string, NonNullable<typeof ses>[number][]>();
  (ses ?? []).forEach((s) => { if (s.assignment_id) byAsg.set(s.assignment_id, [...(byAsg.get(s.assignment_id) ?? []), s]); });
  const todo = (asg ?? []).filter((a) => !(byAsg.get(a.id) ?? []).some((s) => s.finished_at));
  const done = (ses ?? []).filter((s) => s.finished_at);

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <h1 className="page" style={{ margin: 0, textAlign: 'left' }}>{st.name} 학생</h1>
        <form action={logout}><button className="btn ghost small">나가기</button></form>
      </div>

      <h2 className="sec">풀어야 할 숙제</h2>
      {todo.length === 0 && <p className="muted">지금은 숙제가 없어요.</p>}
      <div className="cards">
        {todo.map((a) => {
          const open = (byAsg.get(a.id) ?? []).find((s) => !s.finished_at);
          return (
            <form key={a.id} action={startAssignment} className="card hw">
              <input type="hidden" name="aid" value={a.id} />
              <div>
                <h2>{a.title}</h2>
                <p>{a.problem_ids.length}문제{a.due_date ? ` · ${fmt(a.due_date)}까지` : ''}</p>
              </div>
              <button className="btn small">{open ? '이어서 풀기' : '시작'}</button>
            </form>
          );
        })}
      </div>

      <h2 className="sec">지난 기록</h2>
      {done.length === 0 && <p className="muted">아직 기록이 없어요.</p>}
      <div className="cards">
        {done.map((s) => (
          <Link key={s.id} href={`/solve/s/${s.id}/report`} className="card hw">
            <div>
              <h2>{s.title}</h2>
              <p>{fmt(s.finished_at!)}</p>
            </div>
            <strong className="score">{s.correct}/{s.total}</strong>
          </Link>
        ))}
      </div>
    </>
  );
}
