// 입학 상담 질문지 항목. 여기만 고치면 질문지와 관리자 화면이 같이 바뀝니다.

export const GRADES = ['초1', '초2', '초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3'];
export const STUDY_KINDS = ['교과', '사고력', '경시'];
export const SEMESTERS = ['1', '2'];
export const TARGET_YEAR = 2027;

/** 초3 → 초등학교 */
export const schoolSuffix = (grade: string) =>
  grade.startsWith('초') ? '초등학교' : grade.startsWith('중') ? '중학교' : grade.startsWith('고') ? '고등학교' : '학교';

/** 초1이 / 고2가 */
export const josa = (grade: string) => (/[2459]$/.test(grade) ? '가' : '이');

export type Question =
  | { id: string; label: string; type: 'text' | 'tel' | 'textarea'; required?: boolean; placeholder?: string }
  | { id: string; label: string; type: 'grade'; required?: boolean }
  | { id: string; label: string; type: 'school' }
  | { id: string; label: string; type: 'course' }
  | { id: string; label: string; type: 'history'; hint?: string };

export const QUESTIONS: Question[] = [
  { id: 'student_name', label: '학생 이름', type: 'text', required: true, placeholder: '홍길동' },
  { id: 'grade', label: `${TARGET_YEAR}년 학년`, type: 'grade', required: true },
  { id: 'school', label: '학교', type: 'school' },
  { id: 'history', label: '현재까지 했던 수학공부', type: 'history' },
  { id: 'course', label: '원하는 수업과정', type: 'course' },
  { id: 'parent_phone', label: '학부모 연락처', type: 'tel', required: true, placeholder: '010-0000-0000' },
  { id: 'message', label: '선생님께 하고 싶은 말', type: 'textarea', placeholder: '예) 대면상담하고 싶습니다. 2시~5시 사이에 예약해주세요.' },
];

/** ['초3 교과 1', '초3 교과 2', '초3 사고력 1'] → '초3: 교과(1·2학기), 사고력(1학기)' (예전 '초3 교과' 형식도 그대로 표시) */
export function formatHistory(items: string[]) {
  const by = new Map<string, Map<string, string[]>>();
  for (const it of items) {
    const [g, k, sem] = it.split(' ');
    const kinds = by.get(g) ?? new Map<string, string[]>();
    kinds.set(k, [...(kinds.get(k) ?? []), ...(sem ? [sem] : [])]);
    by.set(g, kinds);
  }
  return GRADES.filter((g) => by.has(g))
    .map((g) => `${g}: ${STUDY_KINDS.filter((k) => by.get(g)!.has(k)).map((k) => {
      const sems = by.get(g)!.get(k)!.sort();
      return sems.length ? `${k}(${sems.join('·')}학기)` : k;
    }).join(', ')}`)
    .join('\n');
}

export const CONSENT_TEXT = '상담을 위해 학생 이름·학년·학교, 학부모 연락처를 받고, 상담이 끝나면 1년 안에 삭제합니다.';

export const STATUSES = ['신규', '확인함', '연락함', '상담완료', '등록', '보류'] as const;
