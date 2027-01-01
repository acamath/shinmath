import { DAYS, SLOTS, courseName, courseText, feeOfCourse, groupOf, slotGroups } from './schedule';
import type { GroupKey } from './schedule';

// 정규수업 신청 (/enroll). 여기만 고치면 신청·확인 화면과 관리자 화면이 같이 바뀜
export const ENROLL_KIND = '정규수업';
/** 첫 수업일(한국 시간). 이날부터는 그 전에 낸 신청을 학부모가 직접 바꿀 수 없음 */
export const ENROLL_START = '2027-01-04';
/** 반 정원. 다 차면 마감, 그 뒤 신청은 대기 */
export const CLASS_SIZE = 9;
export const BOOK_NOTE = '학생별 교재는 개별적으로 연락드립니다.';
export const WAIT_NOTE = '마감된 수업은 대기로 신청되며, 자리가 나면 신청 순서대로 들어갑니다.';
export const JUST_FULL = '방금 정원이 찬 수업이 있습니다. 대기로 신청하시려면 한 번 더 눌러 주세요.';
export const ENROLL_CONSENT = '수업 신청을 위해 학생 이름·학년·학교, 학부모 연락처를 받고, 수업이 끝나면 1년 안에 삭제합니다.';

const START_AT = Date.parse(`${ENROLL_START}T00:00:00+09:00`);
/** 학부모가 직접 바꿀 수 있는지: 첫 수업 전날까지. 개강 뒤에 새로 낸 신청은 원장이 '등록'으로 바꾸기 전까지 */
export const canChange = (createdAt: string, status: string, now = Date.now()) =>
  now < START_AT || (Date.parse(createdAt) >= START_AT && status !== '등록');

/** 신청한 반 → 화면에 보일 한 줄씩 */
export const courseLines = (courses: string[]) =>
  SLOTS.flatMap((s) => slotGroups(s).map((g: GroupKey) => ({ course: courseName(s.label, g), label: s.label, name: courseText(courseName(s.label, g)), period: s.name, days: groupOf(g).label, time: s.time })))
    .filter((c) => courses.includes(c.course))
    .map((c) => ({ ...c, fee: feeOfCourse(c.course) }));

/** 상담으로 요일을 따로 정한 학생 (관리자만 넣음. 학부모 화면에는 이런 선택이 있다는 것을 알리지 않음) */
export const CUSTOM_KIND = '정규수업 상담';
/** 시간대마다 받는 상담 학생 수 */
export const CUSTOM_MAX = 2;
/** time = 교시와 다르게 듣는 시간('5:30 ~ 6:40'), from = 이날부터('2027-01-11'), until = 이날까지만('2027-02-28') */
export type Custom = { label: string; days: string[]; time?: string; from?: string; until?: string };
/** 요일 표시: '월·목', 월~금이면 '매일' */
export const customDays = (days: string[]) => DAYS.every((d) => days.includes(d)) ? '매일' : DAYS.filter((d) => days.includes(d)).join('·');
/** 그 시간대에 수업이 있는 요일 */
export const slotDays = (label: string) => {
  const s = SLOTS.find((x) => x.label === label);
  return s ? DAYS.filter((d) => slotGroups(s).some((g) => (groupOf(g).days as readonly string[]).includes(d))) : [];
};

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
/** 그 시간대 안에서 고를 수 있는 시각 (10분 단위) */
export const slotTicks = (label: string) => {
  const [a, b] = (SLOTS.find((s) => s.label === label)?.time ?? '0:00 ~ 0:00').split(' ~ ').map(toMin);
  return Array.from({ length: (b - a) / 10 + 1 }, (_, i) => a + i * 10).map((m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`);
};
/** 고른 시작·끝 → 저장값. 교시 전체면 빈 값, 잘못 골랐으면 null */
export const partTime = (label: string, from: string, to: string) => {
  const ticks = slotTicks(label);
  const [i, j] = [ticks.indexOf(from), ticks.indexOf(to)];
  if (i < 0 || j <= i) return null;
  return i === 0 && j === ticks.length - 1 ? '' : `${from} ~ ${to}`;
};
/** '5:30 ~ 6:40' → '70분 (5:30~6:40)' */
export const partText = (time: string) => {
  const [a, b] = time.split(' ~ ');
  return `${toMin(b) - toMin(a)}분 (${a}~${b})`;
};
export const customActive = (c: Custom, today: string) => !c.until || c.until >= today;
export const untilText = (until: string) => `${Number(until.slice(5, 7))}월까지`;
/** 아직 시작 전이면 '1/11부터' */
export const fromText = (c: Custom, today: string) => (c.from && c.from > today ? `${Number(c.from.slice(5, 7))}/${Number(c.from.slice(8))}부터` : '');
/** '언제까지' 에서 고를 수 있는 달의 마지막 날 12개 */
export const untilOptions = (today: string) => {
  const [y, m] = (today > ENROLL_START ? today : ENROLL_START).split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m + i, 0)).toISOString().slice(0, 10));
};
