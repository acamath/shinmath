import type { SupabaseClient } from '@supabase/supabase-js';
import { WEEK } from './bookings';

/** 채점한 문제지. results: O 맞음, X 틀림, △ 애매함, T 풀다 멈춤, B 빈칸, S 스캔 없음 */
export type Sheet = { scanned_at: string; results: Record<string, string> | null; items: { no: number; unit?: string | null; type?: string | null }[] | null };

/** 한 학생의 채점한 문제지 모두. 불러오지 못하면 null */
export async function loadSheets(db: SupabaseClient, name: string): Promise<Sheet[] | null> {
  const { data, error } = await db.from('worksheets').select('scanned_at, results, items').eq('student_name', name).not('scanned_at', 'is', null).order('scanned_at').limit(1000);
  return error ? null : (data as Sheet[]);
}

export const sheetDay = (s: Sheet) => new Date(Date.parse(s.scanned_at) + 9 * 3600e3).toISOString().slice(0, 10);
/** 2027-01-04 → 1/4(월) */
export const shortDay = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8))}(${WEEK[new Date(`${day}T00:00:00Z`).getUTCDay()]})`;

type Unit = { name: string; solved: number; good: number; half: number; bad: number };
export type Tally = { solved: number; good: number; bad: number; half: number; blank: number; units: Unit[] };

/** 문제지 여러 장을 합쳐 셈. 스캔이 없는 문항은 빼고, 빈칸과 풀다 멈춘 문항은 '못 풂'으로 따로 셈 */
export function tally(sheets: Sheet[]): Tally {
  const t: Tally = { solved: 0, good: 0, bad: 0, half: 0, blank: 0, units: [] };
  const units = new Map<string, Unit>();
  for (const s of sheets) {
    for (const [no, r] of Object.entries(s.results ?? {})) {
      if (r === 'B' || r === 'T') { t.blank++; continue; }
      const k = r === 'O' ? 'good' : r === 'X' ? 'bad' : r === '△' ? 'half' : null;
      if (!k) continue;
      const item = s.items?.find((x) => String(x.no) === no);
      // '덧셈과 뺄셈 ⑵'처럼 번호만 다른 단원은 하나로
      const name = (item?.unit || item?.type || '').replace(/^\d+\.\s*/, '').replace(/\s*[⑴-⒇]$/, '').trim();
      t[k]++; t.solved++;
      if (!name) continue;
      const u = units.get(name) ?? { name, solved: 0, good: 0, half: 0, bad: 0 };
      u[k]++; u.solved++;
      units.set(name, u);
    }
  }
  t.units = [...units.values()];
  return t;
}

const parts = (t: Tally) => [[t.good, '완벽'], [t.bad, '틀림'], [t.half, '애매함'], [t.blank, '못 풂']] as const;

/** 날짜를 누르면 나오는 요약 */
export function dayLines(t: Tally): string[] {
  if (!t.solved && !t.blank) return [];
  const first = !t.solved ? `${t.blank}문항 모두 못 풂.`
    : t.good === t.solved ? `총 ${t.solved}문항 풀었는데 모두 완벽.${t.blank ? ` ${t.blank}문항은 못 풂.` : ''}`
      : `총 ${t.solved}문항 풀었는데 ${parts(t).slice(0, 3).filter(([n]) => n).map(([n, w]) => `${n}문항 ${w}`).join(', ')}.${t.blank ? ` ${t.blank}문항은 못 풂.` : ''}`;
  const missed = t.units.map((u) => ({ name: u.name, n: u.bad + u.half })).filter((u) => u.n).sort((a, b) => b.n - a.n);
  const top = missed.filter((u) => u.n === missed[0].n);
  if (!missed.length) return [first];
  return [first, missed[0].n > 1 && top.length <= 2
    ? `${top.map((u) => u.name).join(', ')} 문제를 특히 많이 틀림. 연습이 필요함.`
    : `틀리거나 애매한 단원: ${missed.slice(0, 4).map((u) => u.name).join(', ')}${missed.length > 4 ? ' 등' : ''}`];
}

/** 채점 칸의 한 줄: '20문항 풀이 (14 완벽, 4 틀림, 2 애매함)' */
export const countText = (t: Tally) =>
  `${t.solved}문항 풀이 (${parts(t).filter(([n]) => n).map(([n, w]) => `${n} ${w}`).join(', ')})`;

/** 지금까지 푼 것을 모두 더한 결과. 채점이 들어올 때마다 저절로 바뀜 */
export const totalText = (t: Tally) => `지금까지 모두 ${t.solved}문항 풀어 ${t.good}문항 완벽 (${Math.round((t.good / t.solved) * 100)}%)`;

/** '나눗셈이', '분수가' */
const subject = (w: string) => `${w}${((w.charCodeAt(w.length - 1) - 0xac00) % 28) > 0 ? '이' : '가'}`;
/** 총평의 '연습할 것' 앞에 넣는 약한 단원: 3문항 넘게 풀어 60%를 넘지 못한 단원 가운데 둘까지 */
export function weakLines(t: Tally): string[] {
  const rate = (u: Unit) => (u.good + u.half / 2) / u.solved;
  return t.units.filter((u) => u.solved >= 3 && rate(u) <= 0.6).sort((a, b) => rate(a) - rate(b) || b.solved - a.solved).slice(0, 2)
    .map((u) => `${subject(u.name)} 약함 (${u.solved}문항 중 ${u.good}문항 완벽)`);
}
