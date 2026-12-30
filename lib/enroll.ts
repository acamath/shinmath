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
export type Custom = { label: string; days: string[] };
export const customDays = (days: string[]) => DAYS.filter((d) => days.includes(d)).join('·');
/** 그 시간대에 수업이 있는 요일 */
export const slotDays = (label: string) => {
  const s = SLOTS.find((x) => x.label === label);
  return s ? DAYS.filter((d) => slotGroups(s).some((g) => (groupOf(g).days as readonly string[]).includes(d))) : [];
};
