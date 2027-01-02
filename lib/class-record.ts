import type { SupabaseClient } from '@supabase/supabase-js';
import { loadSeats } from './enroll-seats';
import { CUSTOM_KIND, ENROLL_KIND, customActive, customDays, fromText, untilText, type Custom } from './enroll';
import { FREE_DAYS, formatFreeLines } from './free';
import { SLOTS, courseName, periodText, slotGroups } from './schedule';
import { todayKST } from './bookings';

const FREE_KIND = '12월 무료수업';
type Row = { id: string; student_name: string; parent_phone: string; answers: { kind?: string; free?: string[]; absent?: string[]; course?: string[]; custom?: Custom; starts?: string; times?: Record<string, string> } };
type Sheet = { student_name: string; title: string; score: number | null; total: number; scanned_at: string | null };
export type ClassRecord = { free: string[]; regular: string[] };

const digits = (s: string) => s.replace(/\D/g, '');
const kstDay = (iso: string) => new Date(Date.parse(iso) + 9 * 3600 * 1000).toISOString().slice(5, 10);
const near = (time: string) => time.replace(' ~ ', '~');

/** 학생(연락처+이름) 한 명의 무료수업(날짜·시간·점수·결석)과 정규수업 신청 */
export function recordOf(all: Row[], sheets: Sheet[], waitingOf: (id: string) => string[], phone: string, name: string): ClassRecord {
  const mine = all.filter((r) => r.student_name === name && digits(r.parent_phone) === phone);
  const frees = mine.filter((r) => r.answers.kind === FREE_KIND);
  const slots = frees.flatMap((r) => r.answers.free ?? []);
  const absent = frees.flatMap((r) => r.answers.absent ?? []);
  const papers = sheets.filter((s) => s.student_name === name && s.title.startsWith(FREE_KIND) && s.scanned_at && s.score !== null);
  const free = FREE_DAYS.flatMap((d) => {
    const time = formatFreeLines(slots.filter((s) => s.startsWith(d.key)))[0];
    const scores = papers.filter((s) => kstDay(s.scanned_at!) === d.key).map((s) => `점수 ${Number(s.score)}/${s.total}`);
    if (!time && !scores.length) return [];
    return [[time ?? `${d.label}(${d.dow})`, ...(absent.includes(d.key) ? ['결석'] : []), ...scores].join(' · ')];
  });
  const regular = mine.flatMap((r) => {
    if (r.answers.kind === CUSTOM_KIND && r.answers.custom) {
      const { label, days, time, until } = r.answers.custom;
      const from = fromText(r.answers.custom, todayKST());
      return [[`${customDays(days)} ${periodText(label)} 등록 (${near(time || (SLOTS.find((s) => s.label === label)?.time ?? ''))})`, from, until && untilText(until)].filter(Boolean).join(' · ')];
    }
    if (r.answers.kind !== ENROLL_KIND) return [];
    const waiting = waitingOf(r.id);
    // 정한 달까지 다른 시간에 듣는 학생은 원래 반에 돌아오는 달을 적음
    const until = mine.map((x) => x.answers.custom).find((c) => c?.until && customActive(c, todayKST()))?.until;
    const starts = fromText({ from: r.answers.starts } as Custom, todayKST());
    const back = until ? ` · ${(Number(until.slice(5, 7)) % 12) + 1}월부터` : starts && ` · ${starts}`;
    return SLOTS.flatMap((s) => slotGroups(s).filter((g) => r.answers.course?.includes(courseName(s.label, g)))
      .map((g) => `${g} ${periodText(s.label)} ${waiting.includes(courseName(s.label, g)) ? '대기' : '등록'} (${near(r.answers.times?.[courseName(s.label, g)] ?? s.time)})${back}`));
  });
  return { free, regular };
}

/** 정리표에 넣을 수업 기록. 신청·채점이 바뀌면 화면을 열 때마다 새로 계산. 불러오지 못하면 null */
export async function loadClassRecords(db: SupabaseClient) {
  try {
    const [rows, sheets, seats] = await Promise.all([
      db.from('inquiries').select('id, student_name, parent_phone, answers').in('answers->>kind', [FREE_KIND, ENROLL_KIND, CUSTOM_KIND])
        .is('deleted_at', null).order('created_at').limit(1000),
      db.from('worksheets').select('student_name, title, score, total, scanned_at').like('title', `${FREE_KIND}%`).limit(1000),
      loadSeats(db),
    ]);
    if (rows.error || sheets.error) return null;
    return (phone: string, name: string) => recordOf(rows.data as Row[], sheets.data as Sheet[], seats.waitingOf, phone, name);
  } catch {
    return null;
  }
}
