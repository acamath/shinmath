'use server';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase-server';
import { GRADES, STUDY_KINDS, SEMESTERS } from '@/lib/questions';
import { FREE_DAYS, FREE_TIMES, isOpenDay, isOpenSlot } from '@/lib/free';

export type FreeState = { error?: string };

const ALLOWED_SLOTS = new Set(FREE_DAYS.flatMap((d) => FREE_TIMES.map((t) => `${d.key} ${t}`)));
const ALLOWED_HIST = new Set(GRADES.flatMap((g) => STUDY_KINDS.flatMap((k) => SEMESTERS.map((sem) => `${g} ${k} ${sem}`))));

export async function submitFree(_prev: FreeState, form: FormData): Promise<FreeState> {
  if (form.get('website')) redirect('/free/done');
  const name = String(form.get('student_name') ?? '').trim().slice(0, 30);
  const grade = String(form.get('grade') ?? '');
  if (!name) return { error: '학생 이름을 입력해 주세요.' };
  if (!GRADES.includes(grade)) return { error: '2027년 학년을 골라 주세요.' };
  const free = [...new Set(form.getAll('free').map(String))].filter((v) => ALLOWED_SLOTS.has(v)).sort();
  if (!free.length) return { error: '무료수업 시간을 골라 주세요.' };
  if (free.some((v) => !isOpenDay(v.slice(0, 5)))) return { error: '수업 전날 밤 12시에 신청이 마감됩니다. 마감된 날짜를 빼고 다시 골라 주세요.' };
  if (free.some((v) => !isOpenSlot(v))) return { error: '고를 수 없는 시간이 있습니다. 다시 골라 주세요.' };
  const history = form.getAll('history').map(String).filter((v) => ALLOWED_HIST.has(v));
  const digits = String(form.get('parent_phone') ?? '').replace(/\D/g, '');
  if (!/^010\d{8}$/.test(digits)) return { error: '연락처를 다시 확인해 주세요.' };
  const phone = `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;

  const answers: Record<string, string | string[]> = { kind: '12월 무료수업', student_name: name, grade, free, parent_phone: phone };
  if (history.length) answers.history = history;

  const supabase = await supabaseServer();
  const { error } = await supabase.from('inquiries').insert({ student_name: name, grade, parent_phone: phone, answers, consent: true });
  if (error) {
    console.error('free insert failed', error);
    return { error: '저장 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.' };
  }
  redirect('/free/done');
}
