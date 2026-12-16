// 채점 규칙 (서버에서만 정답과 비교)
const CIRCLED: Record<string, string> = { 'ㄱ': '㉠', 'ㄴ': '㉡', 'ㄷ': '㉢', 'ㄹ': '㉣', 'ㅁ': '㉤', 'ㅂ': '㉥' };
const NUM: Record<string, string> = { '1': '①', '2': '②', '3': '③', '4': '④', '5': '⑤' };

export type BlankPos = { inline: true } | { answer: true } | { band: number; x: number; y: number; w: number; h: number };
export type Blank = { x: number; y: number; w: number; h: number; answer: string; accept: string[]; pos?: BlankPos };
/** 글자+선그림 문항 */
export type Token = { s: string } | { b: number } | { box: 1 } | { gap: number } | { f: [string, string] } | { fb: [number, number] };
export type Cell = { tokens: Token[]; cs?: number; rs?: number; h?: 1 };
export type DocLine = { t: 'line'; tokens: Token[]; indent?: number; right?: boolean };
export type DocBlock = DocLine | { t: 'frame'; lines: DocLine[]; cloze?: boolean } | { t: 'table'; rows: Cell[][]; left?: number } | { t: 'svg'; svg: string; ratio: number; wpt: number; left: number; fs?: number; raster?: boolean; marks?: { m: string; x: number; y: number }[] };
export type Match = { anchors: [number, number][]; pairs: [number, number][]; dots?: { band: number; x: number; y: number }[] };
export type Choice = { options: { x: number; y: number; w: number; h: number }[]; correct: number[] };
export type Problem = {
  id: string; mode: 'input' | 'match' | 'choice' | 'self'; blanks: Blank[]; match: Match | null; choice: Choice | null;
  ratio: number | null; q_path: string; a_path: string; answer: string | null;
  doc?: DocBlock[] | null; context?: DocBlock[] | null;
  grade?: string; term?: number; book?: string; unit?: string; kind?: string; round?: number; no?: number;
};

export function problemLabel(p: Problem) {
  if (!p.grade) return '';
  const book = (p.book ?? '').replace('개념플러스유형 ', '');
  const unit = p.kind === 'final' ? '학업 성취도 평가' : `${p.unit}${p.kind === 'essay' ? ' 서술형' : ''}`;
  return `${p.grade.replace('초', '')}-${p.term} ${book} ${unit} ${p.round}회 ${p.no}번`;
}
export type Given = { blanks?: string[]; pairs?: [number, number][]; choice?: number[]; self?: boolean };

export function normAnswer(s: string) {
  return s
    .replace(/\s+/g, '')
    .replace(/[：∶]/g, ':')
    .replace(/,/g, '')
    .replace(/[ㄱ-ㅂ]/g, (c) => CIRCLED[c] ?? c)
    .replace(/＜/g, '<')
    .replace(/＞/g, '>')
    .replace(/[oO○◯]/g, '○')
    .replace(/[xX×✕]/g, '×');
}

export function blankCorrect(given: string, accept: string[]) {
  const g = normAnswer(given ?? '');
  if (!g) return false;
  const set = new Set(accept.map(normAnswer));
  if (set.has(g)) return true;
  if (/^[1-5]$/.test(g) && set.has(NUM[g])) return true;
  return false;
}

const pairKey = (p: [number, number]) => [...p].sort((a, b) => a - b).join('-');

export function grade(p: Problem, given: Given): { correct: boolean; blanks?: boolean[] } {
  if (p.mode === 'input') {
    const res = p.blanks.map((b, i) => blankCorrect(given.blanks?.[i] ?? '', b.accept));
    return { correct: res.every(Boolean), blanks: res };
  }
  if (p.mode === 'match' && p.match) {
    const want = new Set(p.match.pairs.map(pairKey));
    const got = new Set((given.pairs ?? []).map(pairKey));
    return { correct: want.size === got.size && [...want].every((k) => got.has(k)) };
  }
  if (p.mode === 'choice' && p.choice) {
    const want = [...p.choice.correct].sort().join(',');
    const got = [...new Set(given.choice ?? [])].sort().join(',');
    return { correct: want === got };
  }
  return { correct: !!given.self };
}

/** 학생에게 보내는 문항 정보 (정답 빼고) */
export function publicProblem(p: Problem) {
  return {
    id: p.id,
    mode: p.mode,
    ratio: p.ratio,
    blanks: p.blanks.map(({ x, y, w, h, accept, pos }) => ({ x, y, w, h, pos, numeric: accept.every((a) => /^[0-9./]*$/.test(a)), sym: accept.some((a) => /[㉠-㉭①-⑩<>=○×]/.test(a)), len: Math.max(...accept.map((a) => a.length), 1), frac: accept.length > 0 && accept.every((a) => /^\d+\/\d+$/.test(a)) })),
    doc: p.doc ?? null,
    label: problemLabel(p),
    context: p.context ?? null,
    anchors: p.match?.anchors ?? [],
    dots: p.match?.dots ?? null,
    options: p.choice?.options ?? [],
  };
}
export type PublicProblem = ReturnType<typeof publicProblem>;
