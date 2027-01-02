'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { STATUSES } from '@/lib/questions';
import { todayKST } from '@/lib/bookings';
import { CUSTOM_KIND, ENROLL_KIND, customActive, partTime, untilOptions, type Custom } from '@/lib/enroll';
import { loadSeats } from '@/lib/enroll-seats';

export async function updateInquiry(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const id = String(form.get('id'));
  const status = String(form.get('status'));
  if (!(STATUSES as readonly string[]).includes(status)) return;
  await admin.supabase.from('inquiries').update({ status, memo: String(form.get('memo') ?? '').slice(0, 4000) || null }).eq('id', id);
  revalidatePath(`/admin/inquiries/${id}`);
  revalidatePath('/admin/inquiries');
}

/** 예외: 교시와 다르게 듣는 시간, 상담 학생의 기간. 관리자 화면에만 보임 */
export async function saveException(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const id = String(form.get('id'));
  const { data: r } = await admin.supabase.from('inquiries').select('answers').eq('id', id).maybeSingle();
  if (!r) return;
  const read = (label: string, suffix = '') => partTime(label, String(form.get(`from${suffix}`)), String(form.get(`to${suffix}`)));
  const answers = { ...r.answers };
  if (answers.kind === CUSTOM_KIND) {
    const old = answers.custom as Custom;
    const time = read(old.label);
    if (time === null) return;
    const until = String(form.get('until') ?? '');
    const custom: Custom = { ...old, time: time || undefined };
    // 기간이 끝난 학생은 그사이 자리가 찼을 수 있어 여기서 늘리지 않음
    if (customActive(old, todayKST()) && (!until || until === old.until || untilOptions(todayKST()).includes(until))) custom.until = until || undefined;
    answers.custom = custom;
  } else if (answers.kind === ENROLL_KIND) {
    const times: Record<string, string> = {};
    for (const c of (answers.course ?? []) as string[]) {
      const time = read(c.split(' ')[0], `:${c}`);
      if (time === null) return;
      if (time) times[c] = time;
    }
    answers.times = times;
    const starts = String(form.get('starts') ?? '');
    answers.starts = /^\d{4}-\d{2}-\d{2}$/.test(starts) ? starts : undefined;
  } else return;
  await admin.supabase.from('inquiries').update({ answers }).eq('id', id);
  revalidatePath('/admin', 'layout');
}

export async function deleteInquiry(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  await admin.supabase.from('inquiries').update({ deleted_at: new Date().toISOString() }).eq('id', String(form.get('id')));
  revalidatePath('/admin', 'layout');
  redirect('/admin/inquiries');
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
