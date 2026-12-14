import { redirect } from 'next/navigation';
import { getStudent } from '@/lib/student-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { grade, publicProblem, type Given, type Problem } from '@/lib/grade';
import Runner from './runner';

export const dynamic = 'force-dynamic';

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const st = await getStudent();
  if (!st) redirect('/solve');
  const db = supabaseAdmin();
  const { data: ses } = await db.from('solve_sessions').select('*').eq('id', id).eq('student_id', st.id).maybeSingle();
  if (!ses) redirect('/solve');
  if (ses.finished_at) redirect(`/solve/s/${id}/report`);
  const [{ data: probs }, { data: atts }] = await Promise.all([
    db.from('problems').select('id, mode, blanks, match, choice, ratio, q_path, a_path, answer').in('id', ses.problem_ids),
    db.from('attempts').select('problem_id, given').eq('session_id', id),
  ]);
  const map = new Map((probs ?? []).map((p) => [p.id, p as Problem]));
  const list = (ses.problem_ids as string[]).map((pid) => map.get(pid)).filter(Boolean) as Problem[];
  const done: Record<string, { given: Given; result: ReturnType<typeof grade> }> = {};
  (atts ?? []).forEach((a) => {
    const p = map.get(a.problem_id);
    if (p) done[a.problem_id] = { given: a.given as Given, result: grade(p, a.given as Given) };
  });
  return <Runner sid={id} title={ses.title} problems={list.map(publicProblem)} done={done} />;
}
