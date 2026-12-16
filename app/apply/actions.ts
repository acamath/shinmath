'use server';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase-server';
import { QUESTIONS, GRADES, STUDY_KINDS, SEMESTERS, schoolSuffix } from '@/lib/questions';
import { notifyNewInquiry } from '@/lib/notify';
import { CLASSES } from '@/lib/schedule';

export type SubmitState = { error?: string };

export async function submitInquiry(_prev: SubmitState, form: FormData): Promise<SubmitState> {
  if (form.get('website')) redirect('/apply/done'); // 봇은 조용히 통과시킨 척
  if (form.get('consent') !== 'yes') return { error: '개인정보 수집·이용에 동의해 주세요.' };

  const answers: Record<string, string | string[]> = {};
  for (const q of QUESTIONS) {
    if (q.type === 'history') {
      const allowed = new Set(GRADES.flatMap((g) => STUDY_KINDS.flatMap((k) => SEMESTERS.map((sem) => `${g} ${k} ${sem}`))));
      const vals = form.getAll(q.id).map(String).filter((v) => allowed.has(v));
      if (vals.length) answers[q.id] = vals;
      continue;
    }
    if (q.type === 'course') {
      const cs = CLASSES.filter((c) => form.getAll('course').map(String).includes(c));
      if (cs.length) answers.course = cs;
      continue;
    }
    if (q.type === 'school') {
      const nm = String(form.get('school_name') ?? '').trim().slice(0, 30);
      if (form.get('school_undecided') === 'yes') answers.school = '미배정';
      else if (nm) answers.school = nm + schoolSuffix(String(answers.grade ?? ''));
      continue;
    }
    let v = String(form.get(q.id) ?? '').trim();
    if (q.type === 'grade' && !GRADES.includes(v)) v = '';
    if (v) answers[q.id] = v.slice(0, q.type === 'textarea' ? 2000 : 60);
    if (q.required && !answers[q.id]) return { error: q.id === 'grade' ? '2027년 학년을 골라 주세요.' : q.id === 'student_name' ? '학생 이름을 입력해 주세요.' : `'${q.label}' 항목을 입력해 주세요.` };
  }

  const digits = String(answers.parent_phone).replace(/\D/g, '');
  if (!/^0\d{8,10}$/.test(digits)) return { error: '연락처를 다시 확인해 주세요. (예: 010-1234-5678)' };
  const phone = digits.length === 11 ? `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}` : digits;
  answers.parent_phone = phone;

  const supabase = await supabaseServer();
  const { error } = await supabase.from('inquiries').insert({
    student_name: answers.student_name as string,
    grade: answers.grade as string,
    parent_phone: phone,
    answers,
    consent: true,
  });
  if (error) {
    console.error('inquiry insert failed', error);
    return { error: '접수 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.' };
  }

  await notifyNewInquiry(answers).catch((e) => console.error('notify failed', e));
  redirect('/apply/done');
}
