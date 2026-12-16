// 시간표·수강료 — 숫자만 고치면 /schedule 페이지가 바뀜
export const WEEKS = 4; // 매월 1일~28일 = 4주
export const CAPACITY = 9; // 반 정원

export const DAYS = ['월', '화', '수', '목', '금'] as const;

// 타임별 시간과 요일별 반 (빈 칸은 '')
export const SLOTS: { time: string; classes: string[] }[] = [
  { time: '2:45 ~ 3:45', classes: ['초4', '초1', '초4', '초1', '초4'] },
  { time: '4:00 ~ 5:00', classes: ['초5', '초2', '초5', '초2', '초5'] },
  { time: '5:15 ~ 6:15', classes: ['초6', '초3', '초6', '초3', '초6'] },
  { time: '6:30 ~ 8:30', classes: ['중1', '', '중1', '', '중1'] },
];

// perMinute = 교육청 교습비 기준 분당 단가(원, 단과)
export const FEES: { grades: string; days: string; perWeek: number; minutes: number; perMinute: number }[] = [
  { grades: '초1 · 초2 · 초3', days: '화 · 목', perWeek: 2, minutes: 60, perMinute: 195 },
  { grades: '초4 · 초5 · 초6', days: '월 · 수 · 금', perWeek: 3, minutes: 60, perMinute: 195 },
  { grades: '중1', days: '월 · 수 · 금', perWeek: 3, minutes: 120, perMinute: 212 },
];

export const monthlyFee = (f: (typeof FEES)[number]) => f.perMinute * f.minutes * f.perWeek * WEEKS;
