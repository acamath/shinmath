// 시간표·수강료 — 숫자만 고치면 /schedule 페이지가 바뀜
export const PER_MINUTE = 195; // 초등 분당 수강료(원)
export const MINUTES = 90; // 1회 수업 시간(분)
export const WEEKS = 4; // 한 달 = 4주
export const CAPACITY = 9; // 반 정원

export const DAYS = ['월', '화', '수', '목', '금'] as const;

// 타임별 시간과 요일별 반 (빈 칸은 '')
export const SLOTS: { time: string; classes: string[] }[] = [
  { time: '14:30 ~ 16:00', classes: ['초4', '초1', '초4', '초1', '초4'] },
  { time: '16:10 ~ 17:40', classes: ['초5', '초2', '초5', '초2', '초5'] },
  { time: '17:50 ~ 19:20', classes: ['초6', '초3', '초6', '초3', '초6'] },
];

export const FEES: { grades: string; days: string; perWeek: number }[] = [
  { grades: '초1 · 초2 · 초3', days: '화 · 목', perWeek: 2 },
  { grades: '초4 · 초5 · 초6', days: '월 · 수 · 금', perWeek: 3 },
];

export const monthlyFee = (perWeek: number) => PER_MINUTE * MINUTES * perWeek * WEEKS;
