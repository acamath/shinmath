// 2026년 12월 무료수업: 날짜와 30분 칸. 여기만 고치면 신청 페이지와 관리자 화면이 같이 바뀝니다.
export const FREE_DAYS = [
  { key: '12-22', label: '22일', dow: '화' },
  { key: '12-23', label: '23일', dow: '수' },
  { key: '12-28', label: '28일', dow: '월' },
  { key: '12-29', label: '29일', dow: '화' },
  { key: '12-30', label: '30일', dow: '수' },
];
/** 시작 2:00 ~ 6:00 (마지막 수업은 6:30 끝) */
export const FREE_TIMES = ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'];

/** '14:30' → '2:30' */
export const hm = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')}`; };
/** '15:30' → '4:00' (30분 뒤) */
export const endOf = (t: string) => { const [h, m] = t.split(':').map(Number); const e = h * 60 + m + 30; return hm(`${Math.floor(e / 60)}:${e % 60}`); };

/** ['12-22 14:00', '12-22 14:30', '12-28 16:00'] → '22일(화) 2:00~3:00, 28일(월) 4:00~4:30' */
/** 날짜별 한 줄씩 */
export function formatFreeLines(slots: string[]) {
  return FREE_DAYS.map((d) => {
    const ts = FREE_TIMES.filter((t) => slots.includes(`${d.key} ${t}`));
    if (!ts.length) return '';
    // 이어진 칸은 하나로
    const ranges: [string, string][] = [];
    ts.forEach((t) => {
      const last = ranges[ranges.length - 1];
      if (last && FREE_TIMES.indexOf(t) === FREE_TIMES.indexOf(last[1]) + 1) last[1] = t;
      else ranges.push([t, t]);
    });
    return `${d.label}(${d.dow}) ${ranges.map(([a, b]) => `${hm(a)}~${endOf(b)}`).join(', ')}`;
  }).filter(Boolean);
}

export const formatFree = (slots: string[]) => formatFreeLines(slots).join(', ');

/** 한 날짜에 30분(1칸) 또는 1시간(이어진 2칸). 붙은 칸을 누르면 1시간, 떨어진 칸을 누르면 그 칸으로 바뀜 */
export function toggleSlot(slots: Record<string, number[]>, day: string, i: number) {
  const cur = slots[day] ?? [];
  let next: number[];
  if (cur.includes(i)) next = cur.filter((x) => x !== i);
  else if (cur.length === 1 && Math.abs(cur[0] - i) === 1) next = [cur[0], i].sort((a, b) => a - b);
  else next = [i];
  return { ...slots, [day]: next };
}

/** ['12-22 14:00', …] → { '12-22': [0], … } */
export function toPicked(list: string[]) {
  const out: Record<string, number[]> = {};
  list.forEach((v) => {
    const [d, t] = v.split(' ');
    const i = FREE_TIMES.indexOf(t);
    if (i >= 0 && FREE_DAYS.some((x) => x.key === d)) (out[d] ??= []).push(i);
  });
  Object.values(out).forEach((a) => a.sort((x, y) => x - y));
  return out;
}

/** { '12-22': [0], … } → ['12-22 14:00', …] */
export const fromPicked = (p: Record<string, number[]>) =>
  FREE_DAYS.flatMap((d) => (p[d.key] ?? []).map((i) => `${d.key} ${FREE_TIMES[i]}`));

/** 수학공부 표 값('초5 교과 1')에서 교과를 어디까지 했는지 → { done: '초6-2', next: '중1' } (학년 무관, 다음 학기 과정으로 반 구성) */
export function freeClassOf(history: string[] | undefined) {
  let best = -1;
  let done = '';
  (history ?? []).forEach((v) => {
    const m = /^(초|중|고)(\d) 교과 ([12])$/.exec(v);
    if (!m) return;
    const ord = ({ 초: 0, 중: 6, 고: 9 } as Record<string, number>)[m[1]] * 2 + (Number(m[2]) - 1) * 2 + Number(m[3]);
    if (ord > best) { best = ord; done = `${m[1]}${m[2]}-${m[3]}`; }
  });
  if (best < 0) return { done: '', next: '', rank: -1 };
  // 다음 학기: best+1 → 학년 번호
  const g = Math.floor(best / 2); // 0=초1 … 5=초6, 6=중1 …
  const name = (i: number) => (i < 6 ? `초${i + 1}` : i < 9 ? `중${i - 5}` : `고${i - 8}`);
  return { done, next: name(Math.min(g, 11)), rank: g };
}

/** 한국 시간 오늘 'MM-DD' */
export const todayKST = (now = new Date()) => new Date(now.getTime() + 9 * 3600 * 1000).toISOString().slice(5, 10);
/** 수업 전날 자정(한국 시간)까지만 신청·변경 가능 */
export const isOpenDay = (key: string, now = new Date()) => key > todayKST(now);

/** 원장 휴식: 더 이상 새로 신청 받지 않는 칸 (이미 신청한 사람은 그대로) */
export const BLOCKED_SLOTS = new Set([
  '12-23 16:00', '12-23 16:30',
  '12-28 15:00', '12-28 15:30',
  '12-29 15:00', '12-29 15:30',
  '12-30 16:00', '12-30 16:30',
]);
/** 새로 고를 수 있는 칸인지 ('12-23 16:00') */
export const isOpenSlot = (v: string, now = new Date()) => isOpenDay(v.slice(0, 5), now) && !BLOCKED_SLOTS.has(v);

/** ISO 시각 → '12/28(월) 오후 8:43' (한국 시간) */
export function fmtKST(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  const h = k.getUTCHours(), m = String(k.getUTCMinutes()).padStart(2, '0');
  const dow = '일월화수목금토'[k.getUTCDay()];
  return `${k.getUTCMonth() + 1}/${k.getUTCDate()}(${dow}) ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m}`;
}
