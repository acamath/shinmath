// 시간표·수강료 — 숫자만 고치면 /schedule 페이지와 상담 신청의 '원하는 수업과정'이 바뀜
export const WEEKS = 4; // 매월 1일~28일 = 4주

export const DAYS = ['월', '화', '수', '목', '금'] as const;

/** 요일 묶음: 월수금 주 3회, 화목 주 2회 */
export const GROUPS = [
  { key: '월수금', days: ['월', '수', '금'], label: '월 · 수 · 금', perWeek: 3 },
  { key: '화목', days: ['화', '목'], label: '화 · 목', perWeek: 2 },
] as const;
export type GroupKey = (typeof GROUPS)[number]['key'];

// 시간대별 반(권장 학년). groups = 그 시간에 여는 요일 묶음
export const SLOTS: { time: string; minutes: number; label: string; groups: GroupKey[] }[] = [
  { time: '2:30 ~ 4:00', minutes: 90, label: '초1~3', groups: ['월수금', '화목'] },
  { time: '4:15 ~ 5:45', minutes: 90, label: '초3~5', groups: ['월수금', '화목'] },
  { time: '6:00 ~ 7:30', minutes: 90, label: '초5~6', groups: ['월수금', '화목'] },
  { time: '7:45 ~ 9:45', minutes: 120, label: '중등', groups: ['월수금'] },
];

// perMinute = 교육청 교습비 기준 분당 단가(원, 단과), fee = 실제 받는 월 수강료(상한 이하)
export const FEES: { level: '초등' | '중등'; group: GroupKey; minutes: number; perMinute: number; fee: number }[] = [
  { level: '초등', group: '월수금', minutes: 90, perMinute: 195, fee: 210000 },
  { level: '초등', group: '화목', minutes: 90, perMinute: 195, fee: 140000 },
  { level: '중등', group: '월수금', minutes: 120, perMinute: 212, fee: 300000 },
];

export const groupOf = (k: GroupKey) => GROUPS.find((g) => g.key === k)!;
// 교육청 상한(참고용): perMinute × minutes × 주 횟수 × WEEKS
export const feeCap = (f: (typeof FEES)[number]) => f.perMinute * f.minutes * groupOf(f.group).perWeek * WEEKS;

/** 수업과정 이름: "초1~3 월수금" */
export const courseName = (label: string, g: GroupKey) => `${label} ${g}`;
export const CLASSES = SLOTS.flatMap((s) => s.groups.map((g) => courseName(s.label, g)));
export const feeOfCourse = (c: string) => {
  const [label, g] = c.split(' ');
  return FEES.find((f) => f.group === g && f.level === (label.startsWith('중') ? '중등' : '초등'))?.fee ?? 0;
};
