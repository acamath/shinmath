// 시간표·수강료 — 숫자만 고치면 /schedule 페이지가 바뀜
export const WEEKS = 4; // 매월 1일~28일 = 4주

export const DAYS = ['월', '화', '수', '목', '금', '토'] as const;

// 타임별 시간과 요일별 반 (빈 칸은 '')
export const SLOTS: { time: string; classes: string[] }[] = [
  { time: '2:30 ~ 4:00', classes: ['초1', '초2', '초1', '초2', '초1', '초2'] },
  { time: '4:15 ~ 5:45', classes: ['초3', '초4', '초3', '초4', '초3', '초4'] },
  { time: '6:00 ~ 7:30', classes: ['초5', '초6', '초5', '초6', '초5', '초6'] },
  { time: '7:45 ~ 9:45', classes: ['중1', '', '중1', '', '중1', ''] },
];

// perMinute = 교육청 교습비 기준 분당 단가(원, 단과), fee = 실제 받는 월 수강료(상한 이하)
export const FEES: { grades: string; days: string; perWeek: number; minutes: number; perMinute: number; fee: number }[] = [
  { grades: '초1 · 초3 · 초5', days: '월 · 수 · 금', perWeek: 3, minutes: 90, perMinute: 195, fee: 210000 },
  { grades: '초2 · 초4 · 초6', days: '화 · 목 · 토', perWeek: 3, minutes: 90, perMinute: 195, fee: 210000 },
  { grades: '중1', days: '월 · 수 · 금', perWeek: 3, minutes: 120, perMinute: 212, fee: 300000 },
];

// 교육청 상한(참고용): perMinute × minutes × perWeek × WEEKS
export const feeCap = (f: (typeof FEES)[number]) => f.perMinute * f.minutes * f.perWeek * WEEKS;

/** 시간표에 나오는 반 이름 (초1, 초2, …, 중1) */
const ORDER = '초중고';
export const CLASSES = [...new Set(SLOTS.flatMap((s) => s.classes).filter(Boolean))].sort(
  (a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]) || a.localeCompare(b),
);
