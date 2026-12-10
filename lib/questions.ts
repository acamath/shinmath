// 입학 상담 질문지 항목. 여기만 고치면 질문지와 관리자 화면이 같이 바뀝니다.

export type Question =
  | { id: string; label: string; type: 'text' | 'tel' | 'textarea'; required?: boolean; placeholder?: string }
  | { id: string; label: string; type: 'radio' | 'checkbox'; required?: boolean; options: string[]; hint?: string };

export const QUESTIONS: Question[] = [
  { id: 'student_name', label: '학생 이름', type: 'text', required: true, placeholder: '홍길동' },
  {
    id: 'grade',
    label: '학년 (2027년 기준)',
    type: 'radio',
    required: true,
    options: ['초1', '초2', '초3', '초4', '초5', '초6', '중등'],
  },
  { id: 'school', label: '학교', type: 'text', placeholder: '○○초등학교' },
  { id: 'parent_phone', label: '학부모 연락처', type: 'tel', required: true, placeholder: '010-0000-0000' },
  { id: 'relation', label: '학생과의 관계', type: 'radio', options: ['어머니', '아버지', '기타'] },
  {
    id: 'level',
    label: '현재 수학 수준',
    type: 'radio',
    options: ['선행 중', '학년 수준', '보충이 필요함', '잘 모르겠음'],
  },
  {
    id: 'study_methods',
    label: '지금 수학 공부 방법',
    type: 'checkbox',
    hint: '여러 개 선택 가능',
    options: ['학원', '학습지', '과외', '혼자 공부', '없음'],
  },
  { id: 'attitude', label: '아이가 수학을 대하는 태도', type: 'radio', options: ['좋아함', '보통', '어려워함'] },
  {
    id: 'preferred_days',
    label: '희망 수업 요일',
    type: 'checkbox',
    hint: '초1~3은 화·목, 초4~6은 월·수·금 수업입니다',
    options: ['월·수·금', '화·목', '상담 후 결정'],
  },
  {
    id: 'preferred_time',
    label: '희망 시간대',
    type: 'checkbox',
    hint: '여러 개 선택 가능',
    options: ['1타임 (오후 이른 시간)', '2타임', '3타임 (저녁)', '상담 후 결정'],
  },
  { id: 'source', label: '신수학을 알게 된 경로', type: 'radio', options: ['교습소 유리창', '지인 소개', '인터넷 검색', '기타'] },
  { id: 'contact_method', label: '원하는 상담 방법', type: 'radio', options: ['전화', '방문', '문자'] },
  { id: 'contact_time', label: '연락 가능한 시간', type: 'text', placeholder: '예: 평일 오후 2시 이후' },
  { id: 'message', label: '선생님께 하고 싶은 말', type: 'textarea', placeholder: '아이의 성향, 걱정되는 점 등 편하게 적어 주세요' },
];

export const CONSENT_TEXT =
  '수집 항목: 학생 이름·학년·학교, 학부모 연락처, 위 응답 내용 / 목적: 입학 상담 / 보관 기간: 상담 종료 후 1년 (요청 시 즉시 삭제). 동의를 거부할 수 있으나 이 경우 상담 신청이 어렵습니다.';

export const STATUSES = ['신규', '연락함', '상담완료', '등록', '보류'] as const;
