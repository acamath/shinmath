'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';

export async function createAssignments(_prev: { error?: string; ok?: string }, form: FormData) {
  const a = await requireAdmin();
  if (!a) redirect('/admin/login');
  const students = form.getAll('student').map(String);
  const sets = form.getAll('set').map((s) => JSON.parse(String(s)) as { title: string; ids: string[] });
  const due = String(form.get('due') ?? '') || null;
  const together = form.get('together') === 'yes';
  if (!students.length) return { error: '학생을 골라 주세요.' };
  if (!sets.length) return { error: '문제 묶음을 골라 주세요.' };
  const bundles = together
    ? [{ title: sets.map((s) => s.title).join(' + ').slice(0, 120), ids: sets.flatMap((s) => s.ids) }]
    : sets;
  const rows = students.flatMap((sid) => bundles.map((b) => ({ student_id: sid, title: b.title, problem_ids: b.ids, due_date: due })));
  const { error } = await a.supabase.from('assignments').insert(rows);
  if (error) return { error: error.message };
  revalidatePath('/admin/assign');
  return { ok: `숙제 ${rows.length}개를 냈어요.` };
}

export async function deleteAssignment(form: FormData) {
  const a = await requireAdmin();
  if (!a) redirect('/admin/login');
  await a.supabase.from('assignments').delete().eq('id', String(form.get('id')));
  revalidatePath('/admin/assign');
}
