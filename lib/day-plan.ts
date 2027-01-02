import type { EnrollRow, loadSeats } from './enroll-seats';
import { WEEK } from './bookings';
import { ENROLL_START, customActive, type Custom } from './enroll';
import { EXTRA_CLASS_DAYS, SLOTS, courseName, groupOf, slotGroups } from './schedule';

type Seats = Awaited<ReturnType<typeof loadSeats>>;
type Slot = (typeof SLOTS)[number];
export const personKey = (r: { parent_phone: string; student_name: string }) => `${r.parent_phone.replace(/\D/g, '')}-${r.student_name}`;
export const weekday = (day: string) => WEEK[new Date(`${day}T00:00:00Z`).getUTCDay()];
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);

export type Kid = { row: EnrollRow; time?: string; wait: boolean };
/** 그 교시, 그 요일의 학생. 정한 달까지 다른 시간에 듣는 학생은 그동안 원래 반에서 빠짐. day는 기준 날짜 */
export function kidsAt(seats: Seats, s: Slot, dow: string, day: string): Kid[] {
  const away = new Set(seats.customs.filter((r) => r.answers.custom!.until && customActive(r.answers.custom!, day)).map(personKey));
  const g = slotGroups(s).find((k) => (groupOf(k).days as readonly string[]).includes(dow));
  const c = g && courseName(s.label, g);
  const regular = c ? seats.lists.get(c)!.map((row, i) => ({ row, time: row.answers.times?.[c], wait: i >= seats.cap(c) })).filter((k) => !away.has(personKey(k.row))) : [];
  const custom = seats.customsOf(s.label).filter((r) => r.answers.custom!.days.includes(dow) && customActive(r.answers.custom!, day))
    .map((row) => ({ row, time: row.answers.custom!.time, wait: false }));
  return [...regular, ...custom].sort((a, b) => a.row.student_name.localeCompare(b.row.student_name, 'ko'));
}

const startOf = (r: EnrollRow) => (r.answers.custom as Custom | undefined)?.from ?? r.answers.starts ?? ENROLL_START;
/** 매월 29~31일은 쉬는 날. 그래도 수업하기로 한 날은 빼고 */
export const isFreeDay = (day: string) => Number(day.slice(8)) >= 29 && !EXTRA_CLASS_DAYS.includes(day);

/** 그날 실제로 오는 학생을 교시별로. 아직 시작하지 않은 학생과 대기 학생은 빠짐 */
export function classesOn(seats: Seats, day: string): { slot: Slot; kids: Kid[] }[] {
  if (isFreeDay(day)) return [];
  return SLOTS.map((slot) => ({ slot, kids: kidsAt(seats, slot, weekday(day), day).filter((k) => !k.wait && startOf(k.row) <= day) })).filter((x) => x.kids.length);
}

/** 챙길 일이 '1월 4일(월) …'로 시작하면 그 날짜. 없으면 null */
export function dueDay(line: string, today: string): string | null {
  const m = line.match(/^(\d{1,2})월\s*(\d{1,2})일/) ?? line.match(/^(\d{1,2})\/(\d{1,2})(?!\d)/);
  if (!m) return null;
  const on = (y: number) => `${y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  const y = Number(today.slice(0, 4));
  // 해가 바뀔 때: 오늘과 가장 가까운 해
  return [y - 1, y, y + 1].map(on).filter((d) => !Number.isNaN(Date.parse(d)))
    .sort((a, b) => Math.abs(Date.parse(a) - Date.parse(today)) - Math.abs(Date.parse(b) - Date.parse(today)))[0] ?? null;
}
/** 날짜를 뺀 나머지 글: '1월 4일(월) 2시 테스트' → '2시 테스트' */
export const dueText = (line: string) => line.replace(/^(\d{1,2}월\s*\d{1,2}일|\d{1,2}\/\d{1,2})\s*(\([일월화수목금토]\))?\s*/, '');
