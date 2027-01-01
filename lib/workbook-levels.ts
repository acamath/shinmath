/** 출판사 안내 그림(문제집 뒷면)에서 옮긴 수준표. from·to 는 cols 칸 단위 위치(0 = 첫 칸 왼쪽 끝)이며, 그림의 화살표 길이를 눈으로 읽은 값 */
export type Book = { name: string; from: number; to: number };
export type Series = { name: string; note?: string; cols: string[]; books: Book[] };

const LEVELS = ['하', '중', '상', '최상'];
const b = (name: string, from: number, to: number): Book => ({ name, from, to });
/** 길이 없이 순서만 나온 그림: 한 권에 한 칸씩 */
const steps = (names: string[]) => names.map((n, i) => b(n, i, i + 1));
/** 단계 이름이 없는 그림은 양 끝만 적음 */
const easyToHard = (n: number) => ['쉬움', ...Array<string>(n - 2).fill(''), '어려움'];

export const WORKBOOK_LEVELS: { school: string; series: Series[] }[] = [
  { school: '초등', series: [
    { name: '신사고', note: '라이트쎈 · 우공비Q+Q · 최상위쎈은 3~6학년만', cols: LEVELS, books: [
      b('쎈연산', 0, 1.5), b('우공비 일일수학', 0, 2), b('우공비Q+Q 기본편', 0, 2), b('개념쎈', 0.45, 2.2),
      b('우공비', 0.45, 2.5), b('우공비Q+Q 표준편', 0.5, 2.5), b('라이트쎈', 0.8, 2.5), b('쎈', 1, 3),
      b('우공비Q+Q 발전편', 1, 3.5), b('최상위쎈', 1.7, 4),
    ] },
    { name: '디딤돌', cols: ['개념 이해', '응용', '확장'], books: [
      b('원리', 0, 1), b('연산', 0, 1.3), b('기본', 0, 1.5), b('기본+유형', 0, 2), b('기본+응용', 0, 2), b('문제유형', 0, 2),
      b('응용', 1, 2), b('최상위S', 1.5, 2.3), b('최상위', 1.6, 2.4), b('최상위 사고력', 1.8, 3), b('3% 올림피아드', 2, 3),
    ] },
    { name: '왕수학', cols: easyToHard(4), books: steps(['개념+연산', '기본', '실력', '점프 최상위']) },
  ] },
  { school: '중등', series: [
    { name: '신사고', cols: LEVELS, books: [
      b('쎈개념연산', 0, 1.33), b('베이직쎈', 0, 2), b('개념쎈', 0.33, 2.67), b('라이트쎈', 0.33, 2.67),
      b('쎈B', 0.83, 3), b('쎈', 0.67, 3.33), b('일품', 1.33, 3.67),
    ] },
    { name: '우공비Q+Q', cols: ['개념 · 실전', '기출 · 응용', '고난도 · 심화'], books: steps(['기본+실전', '표준+완성', '발전+심화']) },
    { name: '디딤돌', cols: ['이해', '적용', '응용', '확장'], books: steps(['개념연산', '개념기본', '최상위 라이트', '최상위']) },
    { name: '에이급', cols: ['기본기', '상위권 개념', '내신', '최고난도', '경시 · 영재'],
      books: steps(['수학의 단비', '원리해설수학', '급속충전', '에이급수학', '리미티드에디션']) },
  ] },
  { school: '고등', series: [
    { name: '신사고', cols: LEVELS, books: [
      b('베이직쎈', 0, 2), b('개념쎈라이트', 0.33, 2.33), b('라이트쎈', 0.33, 2.67), b('개념쎈', 0.67, 2.67),
      b('쎈B', 0.83, 3), b('쎈', 0.67, 3.33), b('일품', 1.33, 3.67),
    ] },
    { name: '우공비Q+Q', cols: ['개념 · 실전', '실전 · 심화'], books: steps(['기본+표준', '표준+발전']) },
    { name: 'EBS', cols: easyToHard(5),
      books: steps(['50일 수학', '매쓰 디렉터', '올림포스 · 유형편 · 기출문제집', '수학의 왕도', '올림포스 고난도']) },
    { name: '마플', cols: ['개념', '유형', '수능', '실전'], books: steps(['교과서', '시너지', '수능총정리', '월별기출모의고사']) },
  ] },
];
