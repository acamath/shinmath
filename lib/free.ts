// 2026년 12월 무료수업: 날짜와 30분 칸. 여기만 고치면 신청 페이지와 관리자 화면이 같이 바뀝니다.
export const FREE_DAYS = [
  { key: '12-22', label: '22일', dow: '화' },
  { key: '12-23', label: '23일', dow: '수' },
  { key: '12-28', label: '28일', dow: '월' },
  { key: '12-29', label: '29일', dow: '화' },
  { key: '12-30', label: '30일', dow: '수' },
];
/** 시작 시각 2:00 ~ 6:00 (마지막 칸은 6:30 끝) */
export const FREE_TIMES = ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'];

/** '14:30' → '2:30' */
export const hm = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')}`; };
/** '15:30' → '4:00' (30분 뒤) */
export const endOf = (t: string) => { const [h, m] = t.split(':').map(Number); const e = h * 60 + m + 30; return hm(`${Math.floor(e / 60)}:${e % 60}`); };

/** ['12-22 14:00', '12-22 14:30', '12-28 16:00'] → '22일(화) 2:00~3:00, 28일(월) 4:00~4:30' */
export function formatFree(slots: string[]) {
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
  }).filter(Boolean).join(', ');
}
