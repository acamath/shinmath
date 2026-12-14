import { requireAdmin } from '@/lib/supabase-server';
import AssignForm from './form';
import { deleteAssignment } from './actions';

const fmt = (d: string) => new Date(d).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' });

export default async function Assign() {
  const { supabase } = (await requireAdmin())!;
  const [{ data: students }, { data: sets }, { data: recent }] = await Promise.all([
    supabase.from('students').select('id, name, grade').eq('active', true).order('grade').order('name'),
    supabase.from('problem_sets').select('*').order('grade').order('term').order('book').order('unit_no').order('kind', { ascending: false }).order('round').limit(5000),
    supabase.from('assignments').select('id, title, created_at, due_date, problem_ids, students(name)').order('created_at', { ascending: false }).limit(60),
  ]);
  return (
    <>
      <h1 className="page">숙제 지정</h1>
      {!sets?.length && <p className="muted">아직 올린 문항이 없어요. 먼저 &lsquo;문항&rsquo; 메뉴에서 올려 주세요.</p>}
      <AssignForm students={students ?? []} sets={(sets ?? []) as never} />
      <h2 className="sec">최근 낸 숙제</h2>
      <table className="table">
        <thead><tr><th>날짜</th><th>학생</th><th>숙제</th><th>문제</th><th /></tr></thead>
        <tbody>
          {(recent ?? []).map((r) => (
            <tr key={r.id}>
              <td>{fmt(r.created_at)}</td>
              <td>{(r.students as unknown as { name: string } | null)?.name}</td>
              <td>{r.title}{r.due_date ? ` (~${fmt(r.due_date)})` : ''}</td>
              <td>{r.problem_ids.length}</td>
              <td><form action={deleteAssignment}><input type="hidden" name="id" value={r.id} /><button className="btn ghost small">취소</button></form></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
