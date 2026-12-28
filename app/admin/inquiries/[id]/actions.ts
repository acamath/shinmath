'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { STATUSES } from '@/lib/questions';
import { CUSTOM_KIND } from '@/lib/enroll';
import { loadSeats } from '@/lib/enroll-seats';

export async function updateInquiry(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const id = String(form.get('id'));
  const status = String(form.get('status'));
  if (!(STATUSES as readonly string[]).includes(status)) return;
  await admin.supabase.from('inquiries').update({ status, memo: String(form.get('memo') ?? '').slice(0, 4000) || null }).eq('id', id);
  revalidatePath(`/admin/inquiries/${id}`);
  revalidatePath('/admin');
}

export async function deleteInquiry(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  await admin.supabase.from('inquiries').update({ deleted_at: new Date().toISOString() }).eq('id', String(form.get('id')));
  revalidatePath('/admin');
  redirect('/admin');
}

const pickIds = (form: FormData) => form.getAll('id').map(String).filter(Boolean).slice(0, 300);

/** 휴지통으로 (30일 보관) */
export async function deleteInquiries(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const ids = pickIds(form);
  if (ids.length) await admin.supabase.from('inquiries').update({ deleted_at: new Date().toISOString() }).in('id', ids);
  revalidatePath('/admin', 'layout');
}

/** 휴지통에서 되살리기 */
export async function restoreInquiries(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const ids = pickIds(form);
  // 상담 학생은 그사이 자리가 찼으면 되살리지 않음(이미 자리를 받은 학생이 대기로 밀리지 않게)
  const skipped: string[] = [];
  const { data: rows } = await admin.supabase.from('inquiries').select('id, student_name, answers').in('id', ids);
  for (const r of rows ?? []) {
    if (r.answers?.kind === CUSTOM_KIND) {
      const problem = (await loadSeats(admin.supabase)).customProblem(r.answers.custom);
      if (problem) { skipped.push(`${r.student_name}: ${problem}`); continue; }
    }
    await admin.supabase.from('inquiries').update({ deleted_at: null }).eq('id', r.id);
  }
  revalidatePath('/admin', 'layout');
  return skipped.length ? `되살리지 못한 학생이 있습니다.\n${skipped.join('\n')}` : null;
}

/** 휴지통에서 바로 완전 삭제 */
export async function purgeInquiries(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const ids = pickIds(form);
  if (ids.length) await admin.supabase.from('inquiries').delete().in('id', ids).not('deleted_at', 'is', null);
  revalidatePath('/admin', 'layout');
}

/** 무료수업 결석 표시 켜기/끄기 (answers.absent = ['12-22', …]). 관리자 화면에만 보임 */
export async function toggleAbsent(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const id = String(form.get('id'));
  const day = String(form.get('day'));
  if (!/^\d{2}-\d{2}$/.test(day)) return;
  const { data: r } = await admin.supabase.from('inquiries').select('answers').eq('id', id).maybeSingle();
  if (!r) return;
  const answers = (r.answers ?? {}) as Record<string, unknown>;
  const cur = new Set(((answers.absent ?? []) as string[]));
  if (cur.has(day)) cur.delete(day);
  else cur.add(day);
  await admin.supabase.from('inquiries').update({ answers: { ...answers, absent: [...cur].sort() } }).eq('id', id);
  revalidatePath('/admin/free');
  revalidatePath(`/admin/inquiries/${id}`);
}
