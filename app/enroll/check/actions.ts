'use server';
import { headers } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { CLASSES } from '@/lib/schedule';
import { ENROLL_KIND, JUST_FULL, canChange } from '@/lib/enroll';
import { loadSeats } from '@/lib/enroll-seats';

type Answers = { pin?: string; course?: string[]; message?: string; message_at?: string; course_at?: Record<string, string>; course_changes?: { at: string; from: string[] }[] } & Record<string, unknown>;
export type Enrollment = { grade: string; course: string[]; message: string; open: boolean; waiting: string[]; full: string[]; ownPin: boolean };
export type Found = ({ ok: true } & Enrollment) | { ok: false; error: string };

const MAX_FAILS = 10;
/** 한 학생에게 하루 동안 틀릴 수 있는 횟수. 여러 곳에서 번호를 차례로 넣어 보는 것을 막음 */
const MAX_FAILS_STUDENT = 30;

/** 이름 + 비밀번호 4자리(따로 정하지 않았으면 연락처 끝 4자리)로 가장 최근 신청 찾기. 같은 곳에서 10분에 10번 틀리면 잠시 막음 */
async function find(nameIn: string, codeIn: string) {
  const name = String(nameIn).trim().slice(0, 30);
  const code = String(codeIn);
  if (!name) return { error: '학생 이름을 입력해 주세요.' };
  if (!/^\d{4}$/.test(code)) return { error: '비밀번호 4자리를 입력해 주세요.' };
  const db = supabaseAdmin();
  const ip = `enroll:${((await headers()).get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'}`;
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await db.from('login_failures').select('id', { count: 'exact', head: true }).eq('ip', ip).gte('at', since);
  if ((count ?? 0) >= MAX_FAILS) return { error: '여러 번 틀려서 잠시 잠겼습니다. 10분 뒤에 다시 시도해 주세요.' };
  const { data, error } = await db.from('inquiries').select('id, created_at, grade, parent_phone, status, answers')
    .eq('student_name', name).eq('answers->>kind', ENROLL_KIND).is('deleted_at', null).order('created_at', { ascending: false });
  if (error) {
    console.error('enroll lookup failed', error);
    return { error: '잠시 후 다시 시도해 주세요.' };
  }
  const student = data.length ? `enroll-student:${data[0].id}` : '';
  if (student) {
    const day = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count: fails } = await db.from('login_failures').select('id', { count: 'exact', head: true }).eq('ip', student).gte('at', day);
    if ((fails ?? 0) >= MAX_FAILS_STUDENT) return { error: '여러 번 틀려서 잠겼습니다. 선생님께 연락해 주세요.' };
  }
  const row = data.find((r) => (r.answers?.pin ?? r.parent_phone.slice(-4)) === code);
  if (!row) {
    await db.from('login_failures').insert(student ? [{ ip }, { ip: student }] : [{ ip }]);
    return { error: '신청 내역이 없습니다. 이름과 번호를 확인해 주세요.' };
  }
  return { db, row, answers: (row.answers ?? {}) as Answers };
}

export async function lookupEnroll(name: string, code: string): Promise<Found> {
  const f = await find(name, code);
  if (!f.row) return { ok: false, error: f.error };
  const seats = await loadSeats(f.db);
  return { ok: true, waiting: seats.waitingOf(f.row.id), full: seats.full, ownPin: !!f.answers.pin, grade: f.row.grade, course: f.answers.course ?? [], message: f.answers.message ?? '', open: canChange(f.row.created_at, f.row.status) };
}

/** 비밀번호 바꾸기. pin 이 빈 값이면 연락처 끝 4자리로. 성공하면 앞으로 쓸 번호를 돌려줌 */
export async function savePin(name: string, code: string, pin: string): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  const f = await find(name, code);
  if (!f.row) return { ok: false, error: f.error };
  if (pin && !/^\d{4}$/.test(pin)) return { ok: false, error: '비밀번호 4자리를 입력해 주세요.' };
  const { pin: _old, ...rest } = f.answers;
  const { data, error } = await f.db.from('inquiries').update({ answers: pin ? { ...rest, pin } : rest }).eq('id', f.row.id).is('deleted_at', null).select('id');
  if (error || !data?.length) {
    console.error('enroll pin failed', error);
    return { ok: false, error: '저장 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.' };
  }
  return { ok: true, code: pin || f.row.parent_phone.slice(-4) };
}

export async function saveEnroll(name: string, code: string, courseIn: string[], messageIn: string, knownFull: string[]): Promise<{ ok: true; waiting: string[]; full: string[] } | { ok: false; error: string; full?: string[] }> {
  const f = await find(name, code);
  if (!f.row) return { ok: false, error: f.error };
  if (!canChange(f.row.created_at, f.row.status)) return { ok: false, error: '변경 기간이 지났습니다. 선생님께 연락해 주세요.' };
  const course = CLASSES.filter((c) => courseIn.includes(c));
  if (!course.length) return { ok: false, error: '수업을 골라 주세요.' };
  const { message: oldMessage, message_at: oldAt, ...rest } = f.answers;
  const before = f.answers.course ?? [];
  const now = new Date().toISOString();
  // 새로 고른 반이 그사이 찼으면 대기인 것을 먼저 알림
  const { full } = await loadSeats(f.db);
  if (course.some((c) => !before.includes(c) && full.includes(c) && !knownFull.includes(c))) return { ok: false, error: JUST_FULL, full };
  // 그대로 둔 반은 신청 순서를 지키고, 새로 고른 반은 지금부터
  const course_at = Object.fromEntries(course.map((c) => [c, before.includes(c) ? f.answers.course_at?.[c] ?? f.row.created_at : now]));
  const answers: Answers = { ...rest, course, course_at, change_unseen: true };
  const message = String(messageIn).trim().slice(0, 2000);
  if (message) {
    answers.message = message;
    // 글이 바뀔 때만 시각을 새로 찍음
    answers.message_at = message === oldMessage ? oldAt ?? f.row.created_at : now;
  }
  if (before.join() !== course.join()) answers.course_changes = [...(f.answers.course_changes ?? []), { at: now, from: before }].slice(-20);
  const { data, error } = await f.db.from('inquiries').update({ answers }).eq('id', f.row.id).is('deleted_at', null).select('id');
  if (error || !data?.length) {
    console.error('enroll update failed', error);
    return { ok: false, error: '저장 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.' };
  }
  const seats = await loadSeats(f.db);
  return { ok: true, waiting: seats.waitingOf(f.row.id), full: seats.full };
}
