import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CLASSES, DAYS, SLOTS, courseName, slotGroups, slotText, groupOf } from './schedule';
import { todayKST } from './bookings';
import { CLASS_SIZE, CUSTOM_KIND, CUSTOM_MAX, ENROLL_KIND, customActive, customDays, type Custom } from './enroll';

export type EnrollRow = {
  id: string; created_at: string; student_name: string; grade: string; parent_phone: string;
  answers: { kind: string; course?: string[]; course_at?: Record<string, string>; times?: Record<string, string>; custom?: Custom; starts?: string; message?: string; message_at?: string; change_unseen?: boolean };
};

/**
 * 반별 명단을 그 반을 신청한 순서대로. 앞에서부터 정원까지, 그 뒤는 대기(자리가 나면 앞사람부터 자동으로 올라옴).
 * 상담으로 요일을 따로 정한 학생이 있으면, 요일마다 CLASS_SIZE 명을 넘지 않도록 그 요일이 든 반의 정원이 줄어듦
 */
export async function loadSeats(db: SupabaseClient) {
  const { data, error } = await db.from('inquiries').select('id, created_at, student_name, grade, parent_phone, answers')
    .in('answers->>kind', [ENROLL_KIND, CUSTOM_KIND]).is('deleted_at', null).order('created_at').limit(1000);
  if (error) throw error;
  const all = data as EnrollRow[];
  const rows = all.filter((r) => r.answers.kind === ENROLL_KIND);
  // 정한 기간이 끝난 상담 학생은 자리에서 빠짐
  const customs = all.filter((r) => r.answers.kind === CUSTOM_KIND && r.answers.custom && customActive(r.answers.custom, todayKST()));
  const at = (r: EnrollRow, c: string) => Date.parse(r.answers.course_at?.[c] ?? r.created_at);
  const lists = new Map(CLASSES.map((c) => [c, rows.filter((r) => (r.answers.course ?? []).includes(c))
    .sort((a, b) => at(a, c) - at(b, c) || a.id.localeCompare(b.id))]));

  const customsOf = (label: string) => customs.filter((r) => r.answers.custom!.label === label);
  const customOn = (label: string, day: string) => customsOf(label).filter((r) => r.answers.custom!.days.includes(day)).length;
  const caps = new Map(SLOTS.flatMap((s) => slotGroups(s).map((g) =>
    [courseName(s.label, g), Math.max(0, CLASS_SIZE - Math.max(...groupOf(g).days.map((d) => customOn(s.label, d))))] as const)));
  const cap = (c: string) => caps.get(c)!;

  return {
    rows,
    customs,
    lists,
    cap,
    customsOf,
    /** 정원이 찬 반 */
    full: CLASSES.filter((c) => lists.get(c)!.length >= cap(c)),
    /** 이 신청이 대기인 반 */
    waitingOf: (id: string) => CLASSES.filter((c) => lists.get(c)!.findIndex((r) => r.id === id) >= cap(c)),
    /** 상담 학생을 이 요일로 넣을 수 없으면 그 이유. 이미 자리를 받은 학생이 대기로 밀리지 않게 함 */
    customProblem: (c: Custom) => {
      if (!customActive(c, todayKST())) return null;
      const { label, days } = c;
      if (customsOf(label).length >= CUSTOM_MAX) return `${slotText(label)}에는 상담 학생이 이미 ${CUSTOM_MAX}명 있습니다.`;
      const slot = SLOTS.find((s) => s.label === label)!;
      const fullDays = DAYS.filter((d) => days.includes(d)).filter((d) => {
        const g = slotGroups(slot).find((k) => (groupOf(k).days as readonly string[]).includes(d))!;
        return Math.min(lists.get(courseName(label, g))!.length, cap(courseName(label, g))) + customOn(label, d) >= CLASS_SIZE;
      });
      return fullDays.length ? `${customDays(fullDays)}요일 ${slotText(label)} 정원 ${CLASS_SIZE}명이 다 찼습니다.` : null;
    },
  };
}
