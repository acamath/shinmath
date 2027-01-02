// 시간표·수강료 — 숫자만 고치면 /schedule 페이지와 상담 신청의 '원하는 수업과정'이 바뀜
export const WEEKS = 4; // 매월 1일~28일 = 4주

/** 29~31일이지만 수업하는 날 */
export const EXTRA_CLASS_DAYS = ['2027-01-29'];

export const DAYS = ['월', '화', '수', '목', '금'] as const;

/** 요일 묶음: 월수금 주 3회, 화목 주 2회 */
export const GROUPS = [
  { key: '월수금', days: ['월', '수', '금'], label: '월 · 수 · 금', perWeek: 3 },
  { key: '화목', days: ['화', '목'], label: '화 · 목', perWeek: 2 },
] as const;
export type GroupKey = (typeof GROUPS)[number]['key'];

// 시간대별 반. label = 저장용 이름(이미 받은 신청이 이 이름으로 저장되어 있으니 바꾸지 말 것), name = 화면에 보이는 이름, who = 시간 옆에 작게 보이는 학년
// fee = 요일 묶음별 실제 월 수강료(교육청 상한 이하), 없는 묶음은 열지 않음
// perMinute = 교육청 교습비 기준 분당 단가(원, 단과): 초등 195, 중등 212
export const SLOTS: { time: string; minutes: number; label: string; name: string; who: string; perMinute: number; fee: Partial<Record<GroupKey, number>> }[] = [
  { time: '2:00 ~ 3:10', minutes: 70, label: '초1~3', name: '1교시', who: '주로 초1~3', perMinute: 195, fee: { 월수금: 163000, 화목: 109000 } },
  { time: '3:30 ~ 5:00', minutes: 90, label: '초3~5', name: '2교시', who: '주로 초3~5', perMinute: 195, fee: { 월수금: 210000, 화목: 140000 } },
  { time: '5:30 ~ 7:00', minutes: 90, label: '초5~6', name: '3교시', who: '주로 초5~6', perMinute: 195, fee: { 월수금: 210000, 화목: 140000 } },
  { time: '7:30 ~ 9:30', minutes: 120, label: '중등', name: '중등과정반', who: '', perMinute: 212, fee: { 월수금: 300000 } },
];

export const groupOf = (k: GroupKey) => GROUPS.find((g) => g.key === k)!;
export const slotGroups = (s: (typeof SLOTS)[number]) => GROUPS.map((g) => g.key).filter((k) => s.fee[k]);
// 교육청 상한(참고용): perMinute × minutes × 주 횟수 × WEEKS
export const feeCap = (s: (typeof SLOTS)[number], g: GroupKey) => s.perMinute * s.minutes * groupOf(g).perWeek * WEEKS;

/** 저장용 수업 이름: "초1~3 월수금" (화면에는 courseText 로) */
export const courseName = (label: string, g: GroupKey) => `${label} ${g}`;
export const CLASSES = SLOTS.flatMap((s) => slotGroups(s).map((g) => courseName(s.label, g)));
export const feeOfCourse = (c: string) => {
  const [label, g] = c.split(' ');
  return SLOTS.find((s) => s.label === label)?.fee[g as GroupKey] ?? 0;
};

/** 몇째 시간인지: '초1~3' → '1교시', '중등' → '4교시' (관리자 시간표와 개인 페이지) */
export const periodText = (label: string) => `${SLOTS.findIndex((s) => s.label === label) + 1}교시`;
/** 저장된 시간대 이름 → 화면 이름: '초1~3' → '1교시' */
export const slotText = (label: string) => SLOTS.find((s) => s.label === label)?.name ?? label;
/** 저장된 수업 이름 → 화면 이름: '초1~3 월수금' → '월수금 1교시' (모르는 이름은 그대로) */
export const courseText = (c: string) => (CLASSES.includes(c) ? `${c.split(' ')[1]} ${slotText(c.split(' ')[0])}` : c);
