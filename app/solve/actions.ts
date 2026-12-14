'use server';
import { redirect } from 'next/navigation';
import { getStudent, loginWithPin, logoutStudent } from '@/lib/student-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { grade, type Given, type Problem } from '@/lib/grade';

export async function pinLogin(_prev: { error?: string }, form: FormData) {
  const res = await loginWithPin(String(form.get('pin') ?? '').replace(/\D/g, ''));
  if (!res.ok) return { error: res.error };
  redirect('/solve');
}

export async function logout() {
  await logoutStudent();
  redirect('/solve');
}

/** 숙제 시작 (풀던 것이 있으면 이어서) */
export async function startAssignment(form: FormData) {
  const st = await getStudent();
  if (!st) redirect('/solve');
  const aid = String(form.get('aid'));
  const db = supabaseAdmin();
  const { data: as } = await db.from('assignments').select('id, title, problem_ids').eq('id', aid).eq('student_id', st.id).maybeSingle();
  if (!as) redirect('/solve');
  const { data: open } = await db.from('solve_sessions').select('id').eq('assignment_id', aid).eq('student_id', st.id).is('finished_at', null).maybeSingle();
  if (open) redirect(`/solve/s/${open.id}`);
  const { data: ses } = await db.from('solve_sessions')
    .insert({ student_id: st.id, assignment_id: aid, title: as.title, problem_ids: as.problem_ids, total: as.problem_ids.length })
    .select('id').single();
  redirect(`/solve/s/${ses!.id}`);
}

async function ownSession(sid: string) {
  const st = await getStudent();
  if (!st) return null;
  const { data } = await supabaseAdmin().from('solve_sessions').select('*').eq('id', sid).eq('student_id', st.id).maybeSingle();
  return data ? { st, ses: data } : null;
}

export type SubmitResult = { correct: boolean; blanks?: boolean[] } | { error: string };

export async function submitAnswer(sid: string, pid: string, given: Given): Promise<SubmitResult> {
  const own = await ownSession(sid);
  if (!own || !own.ses.problem_ids.includes(pid)) return { error: '다시 로그인해 주세요.' };
  if (own.ses.finished_at) return { error: '이미 끝난 숙제예요.' };
  const db = supabaseAdmin();
  const { data: prev } = await db.from('attempts').select('correct, given').eq('session_id', sid).eq('problem_id', pid).maybeSingle();
  const { data: p } = await db.from('problems').select('id, mode, blanks, match, choice, ratio, q_path, a_path, answer').eq('id', pid).single();
  if (prev) return grade(p as Problem, prev.given as Given);
  const r = grade(p as Problem, given);
  await db.from('attempts').insert({ session_id: sid, student_id: own.st.id, problem_id: pid, given, correct: r.correct, mode: (p as Problem).mode });
  return r;
}

export async function finishSession(sid: string) {
  const own = await ownSession(sid);
  if (!own) redirect('/solve');
  const db = supabaseAdmin();
  const { data: at } = await db.from('attempts').select('correct').eq('session_id', sid);
  await db.from('solve_sessions').update({
    finished_at: new Date().toISOString(),
    correct: (at ?? []).filter((a) => a.correct).length,
    total: own.ses.problem_ids.length,
  }).eq('id', sid);
  redirect(`/solve/s/${sid}/report`);
}
