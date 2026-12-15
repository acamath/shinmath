import type { DocBlock, DocLine, PublicProblem, Token } from './grade';

const CIRC = '①②③④⑤⑥⑦⑧⑨⑩';
const HANG = '㉠㉡㉢㉣㉤㉥';

export type Presented = {
  doc: DocBlock[] | null;
  choices: Token[][] | null; // 객관식 선지 (①부터, 또는 ㉠부터)
  markers?: string[];
  cols?: number;
  answerBlank: number | null; // 아래 '답' 칸으로 옮긴 빈칸이 하나일 때
  answerRow: Token[] | null; // 아래 '답' 칸들 ({b} 또는 분수 {fb})
  figChoice?: boolean; // 그림 속 ①~⑤를 눌러 고름
};

const plain = (l: DocLine) => l.tokens.filter((t) => !('gap' in t) && !('s' in t && !t.s.trim()));
const isBlankTok = (x: Token) => 'b' in x || 'fb' in x;
/** '( 빈칸 )', '답| 빈칸' 처럼 빈칸과 괄호만 있는 줄 */
const isAnswerLine = (l: DocLine) => {
  const t = plain(l);
  if (!t.some(isBlankTok)) return false;
  return t.every((x) => isBlankTok(x) || ('s' in x && /^[\s()（）답|,]*$/.test(x.s)));
};
const hasCirc = (l: DocLine) => l.tokens.some((t) => 's' in t && [...CIRC].some((c) => t.s.includes(c)));

/** MathLand식으로 보이게: 객관식은 선지 줄, 답 하나는 아래 '답' 칸 */
export function present(p: PublicProblem): Presented {
  const doc = p.doc;
  if (!doc || p.mode !== 'input') return { doc, choices: null, answerBlank: null, answerRow: null };
  // 글자·그림 없이 선 한두 개뿐인 띠(쓰는 줄)는 지움
  let blocks = doc.filter((b) => !(b.t === 'svg' && !b.svg.includes('<text') && !b.svg.includes('<image') && (b.svg.match(/<path/g) ?? []).length <= 2));
  let answerRow: Token[] | null = null;
  // 풀이 칸 표시('|')만 있는 줄은 지움
  blocks = blocks.filter((b) => !(b.t === 'line' && /^(방법\d*|풀이|답)?\|?$/.test(b.tokens.map((x) => ('s' in x ? x.s : 'b' in x ? '#' : '')).join('').replace(/\s+/g, ''))));
  const ansPos = p.blanks.map((b, i) => (b.pos && 'answer' in b.pos ? i : -1)).filter((i) => i >= 0);
  if (ansPos.length) answerRow = ansPos.map((i) => ({ b: i }));
  else {
    const ks = blocks.map((b, j) => (b.t === 'line' && isAnswerLine(b) ? j : -1)).filter((j) => j >= 0);
    const k = ks.length === 1 ? ks[0] : -1; // 답 줄이 여럿이면((1),(2) 따로) 제자리에 둠
    if (k >= 0) {
      answerRow = plain(blocks[k] as DocLine).filter(isBlankTok);
      blocks.splice(k, 1);
    } else if (p.blanks.length === 1) {
      // 문장 끝의 '( 빈칸 )' 은 떼어 냄
      const k2 = blocks.findIndex((b) => b.t === 'line' && b.tokens.some((x) => 'b' in x));
      if (k2 >= 0) {
        const l = blocks[k2] as DocLine;
        const toks = [...l.tokens];
        const bi = toks.findIndex((x) => 'b' in x);
        let a = bi - 1; while (a >= 0 && ('gap' in toks[a] || ('s' in toks[a] && !(toks[a] as { s: string }).s.trim()))) a--;
        let z = bi + 1; while (z < toks.length && ('gap' in toks[z] || ('s' in toks[z] && !(toks[z] as { s: string }).s.trim()))) z++;
        const before = a >= 0 && 's' in toks[a] ? (toks[a] as { s: string }).s : '';
        const after = z < toks.length && 's' in toks[z] ? (toks[z] as { s: string }).s : '';
        const restAfter = toks.slice(z + 1).filter((x) => !('gap' in x) && !('s' in x && !x.s.trim()));
        if (/\(\s*$/.test(before) && /^\s*\)\s*$/.test(after) && restAfter.length === 0) {
          toks[a] = { s: before.replace(/\(\s*$/, '') };
          blocks[k2] = { ...l, tokens: toks.slice(0, a + 1) };
          answerRow = [{ b: 0 }];
        }
      }
    }
  }
  const answerBlank = answerRow && answerRow.length === 1 && 'b' in answerRow[0] && p.blanks.length === 1 ? answerRow[0].b : null;
  let choices: Token[][] | null = null;
  let markers: string[] = [];
  if (answerBlank === 0) {
    for (const SET of [CIRC, HANG]) {
      const isOpt = (l: DocLine) => l.tokens.some((t) => 's' in t && [...SET].some((c) => t.s.includes(c)));
      // 줄 또는 틀 안 줄들
      const where: { k: number; frame: boolean }[] = [];
      blocks.forEach((b, k) => {
        if (b.t === 'line' && isOpt(b)) where.push({ k, frame: false });
        if (b.t === 'frame' && b.lines.some(isOpt) && b.lines.every((l) => isOpt(l))) where.push({ k, frame: true });
      });
      if (!where.length) continue;
      const lines = where.flatMap((w) => (w.frame ? (blocks[w.k] as { lines: DocLine[] }).lines : [blocks[w.k] as DocLine]));
      const toks: Token[] = lines.flatMap((l) => [...l.tokens, { s: ' ' }]);
      const opts: Token[][] = [];
      const mk: string[] = [];
      for (const t of toks) {
        if ('s' in t) {
          for (const part of t.s.split(new RegExp(`([${SET}])`))) {
            if (!part) continue;
            if (part.length === 1 && SET.includes(part)) { opts.push([]); mk.push(part); }
            else if (opts.length) opts[opts.length - 1].push({ s: part });
          }
        } else if (opts.length && !('gap' in t)) opts[opts.length - 1].push(t);
      }
      const clean = opts.map((o) => {
        const r = [...o];
        while (r.length && 's' in r[0] && !r[0].s.trim()) r.shift();
        while (r.length && 's' in r[r.length - 1] && !(r[r.length - 1] as { s: string }).s.trim()) r.pop();
        return r;
      });
      const okCount = SET === CIRC ? clean.length >= 4 && clean.length <= 5 : clean.length >= 2 && clean.length <= 6;
      const seq = mk.every((m, i) => m === SET[i]);
      if (okCount && seq && clean.every((o) => o.length) && (SET === CIRC || (p.blanks[0]?.len ?? 9) <= 1)) {
        choices = clean; markers = mk;
        const drop = new Set(where.map((w) => w.k));
        blocks = blocks.filter((_, k) => !drop.has(k));
        break;
      }
    }
  }
  // 그림 속에 ①~⑤가 있고 답이 번호 하나면 그림에서 고르기
  let figChoice = false;
  if (!choices && answerBlank === 0 && (p.blanks[0]?.len ?? 9) <= 1 && p.blanks[0]?.sym && blocks.some((b) => b.t === 'svg' && (b.marks?.length ?? 0) >= 2)) {
    figChoice = true;
    answerRow = null;
  }
  const longest = Math.max(0, ...(choices ?? []).map((o) => o.reduce((n, t) => n + ('s' in t ? t.s.length : 'f' in t ? 3 : 1), 0)));
  const cols = longest <= 9 ? 5 : longest <= 20 ? 2 : 1;
  return { doc: blocks, choices, answerBlank, answerRow, cols, markers, figChoice };
}

export const CIRCLED = CIRC;
