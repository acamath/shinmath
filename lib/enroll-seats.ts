import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CLASSES } from './schedule';
import { CLASS_SIZE, ENROLL_KIND } from './enroll';

export type EnrollRow = { id: string; created_at: string; student_name: string; grade: string; parent_phone: string; answers: { course?: string[]; course_at?: Record<string, string>; message?: string; change_unseen?: boolean } };

/** 반별 명단을 그 반을 신청한 순서대로. 앞의 CLASS_SIZE 명이 정원, 그 뒤는 대기(자리가 나면 앞사람부터 자동으로 올라옴) */
export async function loadSeats(db: SupabaseClient) {
  const { data, error } = await db.from('inquiries').select('id, created_at, student_name, grade, parent_phone, answers')
    .eq('answers->>kind', ENROLL_KIND).is('deleted_at', null).limit(1000);
  if (error) throw error;
  const rows = data as EnrollRow[];
  const at = (r: EnrollRow, c: string) => Date.parse(r.answers.course_at?.[c] ?? r.created_at);
  const lists = new Map(CLASSES.map((c) => [c, rows.filter((r) => (r.answers.course ?? []).includes(c))
    .sort((a, b) => at(a, c) - at(b, c) || a.id.localeCompare(b.id))]));
  return {
    rows,
    lists,
    /** 정원이 찬 반 */
    full: CLASSES.filter((c) => lists.get(c)!.length >= CLASS_SIZE),
    /** 이 신청이 대기인 반 */
    waitingOf: (id: string) => CLASSES.filter((c) => lists.get(c)!.findIndex((r) => r.id === id) >= CLASS_SIZE),
  };
}
