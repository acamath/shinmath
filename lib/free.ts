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
