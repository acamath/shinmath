'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { todayKST } from '@/lib/bookings';
import { CUSTOM_KIND, customDays, partTime, slotDays, untilOptions, type Custom } from '@/lib/enroll';
import { loadSeats } from '@/lib/enroll-seats';
import { GRADES } from '@/lib/questions';
import { DAYS, GROUPS, SLOTS, slotText } from '@/lib/schedule';

/** saved: 저장할 때마다 1씩 늘어남(입력칸 비우기용) */
export type CustomState = { error?: string; ok?: string; saved: number };

/** 상담으로 받은 학생을 시간대·요일로 직접 넣기 */
export async function addCustom(prev: CustomState, form: FormData): Promise<CustomState> {
  if (!(await requireAdmin())) redirect('/admin/login');
  const fail = (error: string): CustomState => ({ error, saved: prev.saved });
  const name = String(form.get('student_name') ?? '').trim().slice(0, 30);
  const grade = String(form.get('grade') ?? '');
  const digits = String(form.get('parent_phone') ?? '').replace(/\D/g, '');
  const label = String(form.get('label') ?? '');
  const picked = form.getAll('day').map(String);
  const days = DAYS.filter((d) => picked.includes(d));
  if (!name) return fail('이름을 입력해 주세요.');
  if (!GRADES.includes(grade)) return fail('학년을 골라 주세요.');
  if (!/^010\d{8}$/.test(digits)) return fail('연락처를 다시 확인해 주세요.');
  if (!SLOTS.some((s) => s.label === label)) return fail('시간을 골라 주세요.');
  if (!days.length) return fail('요일을 골라 주세요.');
  if (days.some((d) => !slotDays(label).includes(d))) return fail('그 시간에 수업이 없는 요일이 있습니다.');
  if (GROUPS.some((g) => g.days.join() === days.join())) return fail(`${customDays(days)}은 정규반입니다. 정규수업 신청 화면에서 넣어 주세요.`);
  const time = partTime(label, String(form.get('from')), String(form.get('to')));
  if (time === null) return fail('수업 시간을 다시 골라 주세요.');
  const until = String(form.get('until') ?? '');
  if (until && !untilOptions(todayKST()).includes(until)) return fail('기간을 다시 골라 주세요.');

  const db = supabaseAdmin();
  const custom: Custom = { label, days, ...(time && { time }), ...(until && { until }) };
  try {
    const problem = (await loadSeats(db)).customProblem(custom);
    if (problem) return fail(problem);
    const phone = `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
    const { error } = await db.from('inquiries').insert({
      student_name: name, grade, parent_phone: phone, consent: true, status: '확인함',
      answers: { kind: CUSTOM_KIND, student_name: name, grade, parent_phone: phone, custom },
    });
    if (error) throw error;
  } catch (e) {
    console.error('custom insert failed', e);
    return fail('저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
  revalidatePath('/admin', 'layout');
  return { ok: `${name} 학생을 ${customDays(days)} ${slotText(label)}에 넣었습니다.`, saved: prev.saved + 1 };
}
