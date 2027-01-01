'use server';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { GRADES, schoolSuffix } from '@/lib/questions';
import { CLASSES } from '@/lib/schedule';
import { ENROLL_KIND } from '@/lib/enroll';
import { loadSeats } from '@/lib/enroll-seats';

export type EnrollState = { error?: string; dup?: boolean; full?: string[] };

export async function submitEnroll(_prev: EnrollState, form: FormData): Promise<EnrollState> {
  if (form.get('website')) redirect('/enroll/done'); // 봇은 조용히 통과시킨 척
  const picked = form.getAll('course').map(String);
  const course = CLASSES.filter((c) => picked.includes(c));
  if (!course.length) return { error: '수업을 골라 주세요.' };
  const name = String(form.get('student_name') ?? '').trim().slice(0, 30);
  const grade = String(form.get('grade') ?? '');
  if (!name) return { error: '학생 이름을 입력해 주세요.' };
  if (!GRADES.includes(grade)) return { error: '2027년 학년을 골라 주세요.' };
  const digits = String(form.get('parent_phone') ?? '').replace(/\D/g, '');
  if (!/^010\d{8}$/.test(digits)) return { error: '연락처를 다시 확인해 주세요.' };
  if (form.get('consent') !== 'yes') return { error: '개인정보 수집·이용에 동의해 주세요.' };
  const pin = String(form.get('pin') ?? '');
  if (pin && !/^\d{4}$/.test(pin)) return { error: '비밀번호 4자리를 입력해 주세요.' };
  const phone = `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;

  const answers: Record<string, unknown> = { kind: ENROLL_KIND, student_name: name, grade, course, parent_phone: phone, ...(pin && { pin }) };
  const school = String(form.get('school_name') ?? '').trim().slice(0, 30);
  if (form.get('school_undecided') === 'yes') answers.school = '미배정';
  else if (school) answers.school = school + schoolSuffix(grade);
  const message = String(form.get('message') ?? '').trim().slice(0, 2000);
  if (message) answers.message = message;

  const db = supabaseAdmin();
  const { data: old, error: findError } = await db.from('inquiries').select('id')
    .eq('student_name', name).eq('parent_phone', phone).eq('answers->>kind', ENROLL_KIND).is('deleted_at', null).limit(1);
  if (old?.length) return { dup: true };
  let waiting: string[];
  try {
    if (findError) throw findError;
    // 화면을 연 뒤에 정원이 찼으면 대기인 것을 먼저 알림
    const { full } = await loadSeats(db);
    const known = form.getAll('waiting').map(String);
    if (course.some((c) => full.includes(c) && !known.includes(c))) return { full };
    const now = new Date().toISOString();
    answers.course_at = Object.fromEntries(course.map((c) => [c, now]));
    if (message) answers.message_at = now;
    const { data, error } = await db.from('inquiries').insert({ student_name: name, grade, parent_phone: phone, answers, consent: true }).select('id').single();
    if (error) throw error;
    waiting = (await loadSeats(db)).waitingOf(data.id);
  } catch (error) {
    console.error('enroll insert failed', error);
    return { error: '저장 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.' };
  }
  redirect(`/enroll/done${waiting.length ? `?${new URLSearchParams(waiting.map((c) => ['w', c]))}` : ''}`);
}
