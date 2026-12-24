/** 문항별 채점 값: O 맞음, X 틀림, T 풀다 멈춤, B 빈칸, S 스캔 없음 */
export const MARKS = ['O', 'X', 'T', 'B', 'S'] as const;
export type Mark = (typeof MARKS)[number];
export const isMark = (v: unknown): v is Mark => MARKS.includes(v as Mark);
