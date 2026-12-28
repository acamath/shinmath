'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { randomInt } from 'crypto';
import { requireAdmin } from '@/lib/supabase-server';
import { GRADES } from '@/lib/questions';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { removeShare } from '@/lib/papers';

async function admin() {
  const a = await requireAdmin();
  if (!a) redirect('/admin/login');
  return a.supabase;
}

async function newPin(db: Awaited<ReturnType<typeof admin>>) {
  for (let k = 0; k < 20; k++) {
    const pin = String(randomInt(100000, 1000000));
    const { data } = await db.from('students').select('id').eq('pin', pin).maybeSingle();
    if (!data) return pin;
  }
  throw new Error('번호 만들기 실패');
}

export async function createStudent(_prev: { error?: string; ok?: string }, form: FormData) {
  const db = await admin();
  const name = String(form.get('name') ?? '').trim().slice(0, 30);
  const grade = String(form.get('grade') ?? '');
  if (!name) return { error: '이름을 입력해 주세요.' };
  if (!GRADES.includes(grade)) return { error: '학년을 골라 주세요.' };
  const pin = await newPin(db);
  const { error } = await db.from('students').insert({ name, grade, pin });
  if (error) return { error: '저장하지 못했어요: ' + error.message };
  revalidatePath('/admin/students');
  return { ok: `${name} 학생 번호: ${pin}` };
}

export async function resetPin(form: FormData) {
  const db = await admin();
  await db.from('students').update({ pin: await newPin(db) }).eq('id', String(form.get('id')));
  await db.from('student_sessions').delete().eq('student_id', String(form.get('id')));
  revalidatePath('/admin/students');
}

export async function toggleActive(form: FormData) {
  const db = await admin();
  await db.from('students').update({ active: form.get('active') !== 'true' }).eq('id', String(form.get('id')));
  revalidatePath('/admin/students');
}

export async function updateStudent(form: FormData) {
  const db = await admin();
  const grade = String(form.get('grade'));
  if (!GRADES.includes(grade)) return;
  await db.from('students').update({ grade, name: String(form.get('name')).trim().slice(0, 30) }).eq('id', String(form.get('id')));
  revalidatePath('/admin/students');
}

export async function deleteStudent(form: FormData) {
  const db = await admin();
  const id = String(form.get('id'));
  const { data: papers } = await db.from('paper_shares').select('id').eq('student_id', id);
  const files = supabaseAdmin(); // 풀이 그림은 서버 열쇠로만 지울 수 있음
  for (const p of papers ?? []) await removeShare(files, p.id);
  await db.from('students').delete().eq('id', id);
  revalidatePath('/admin/students');
  redirect('/admin/students');
}

export async function overrideAttempt(form: FormData) {
  const db = await admin();
  const id = Number(form.get('id'));
  await db.from('attempts').update({ correct: form.get('correct') === 'true', mode: 'admin' }).eq('id', id);
  const sid = String(form.get('sid'));
  const { data: at } = await db.from('attempts').select('correct').eq('session_id', sid);
  await db.from('solve_sessions').update({ correct: (at ?? []).filter((a) => a.correct).length }).eq('id', sid);
  revalidatePath(`/admin/students/${form.get('student')}`);
}
