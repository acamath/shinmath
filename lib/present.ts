import type { DocBlock, DocLine, PublicProblem, Token } from './grade';

const CIRC = '①②③④⑤⑥⑦⑧⑨⑩';

export type Presented = {
  doc: DocBlock[] | null;
  choices: Token[][] | null; // 객관식 선지 (①부터)
  cols?: number;
  answerBlank: number | null; // 아래 '답' 칸으로 옮긴 빈칸
};

const plain = (l: DocLine) => l.tokens.filter((t) => !('gap' in t) && !('s' in t && !t.s.trim()));
const isAnswerLine = (l: DocLine) => {
  const t = plain(l);
  const txt = t.map((x) => ('s' in x ? x.s.replace(/\s+/g, '') : 'b' in x ? '#' : '?')).join('');
  return /^\(?#\)?$/.test(txt) || /^답\|?#$/.test(txt);
};
const hasCirc = (l: DocLine) => l.tokens.some((t) => 's' in t && [...CIRC].some((c) => t.s.includes(c)));

/** MathLand식으로 보이게: 객관식은 선지 줄, 답 하나는 아래 '답' 칸 */
export function present(p: PublicProblem): Presented {
  const doc = p.doc;
  if (!doc || p.mode !== 'input') return { doc, choices: null, answerBlank: null };
  // 글자·그림 없이 선 한두 개뿐인 띠(쓰는 줄)는 지움
  let blocks = doc.filter((b) => !(b.t === 'svg' && !b.svg.includes('<text') && !b.svg.includes('<image') && (b.svg.match(/<path/g) ?? []).length <= 2));
  let answerBlank: number | null = null;
  // 풀이 칸 표시('|')만 있는 줄은 지움
  blocks = blocks.filter((b) => !(b.t === 'line' && /^(풀이)?\|?$/.test(b.tokens.map((x) => ('s' in x ? x.s : 'b' in x ? '#' : '')).join('').replace(/\s+/g, ''))));
  if (p.blanks.length === 1) {
    const k = blocks.findIndex((b) => b.t === 'line' && isAnswerLine(b));
    if (k >= 0) { blocks.splice(k, 1); answerBlank = 0; }
    else {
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
          answerBlank = 0;
        }
      }
    }
  }
  let choices: Token[][] | null = null;
  if (answerBlank === 0) {
    const idx = blocks.map((b, k) => (b.t === 'line' && hasCirc(b) ? k : -1)).filter((k) => k >= 0);
    const toks: Token[] = idx.flatMap((k) => [...(blocks[k] as DocLine).tokens, { s: ' ' }]);
    const opts: Token[][] = [];
    for (const t of toks) {
      if ('s' in t) {
        // 원문자에서 끊기
        const parts = t.s.split(new RegExp(`([${CIRC}])`));
        for (const part of parts) {
          if (!part) continue;
          if (CIRC.includes(part) && part.length === 1) opts.push([]);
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
    if (clean.length >= 4 && clean.length <= 5 && clean.every((o) => o.length)) {
      choices = clean;
      blocks = blocks.filter((_, k) => !idx.includes(k));
    }
  }
  const longest = Math.max(0, ...(choices ?? []).map((o) => o.reduce((n, t) => n + ('s' in t ? t.s.length : 'f' in t ? 3 : 1), 0)));
  const cols = longest <= 9 ? 5 : longest <= 20 ? 2 : 1;
  return { doc: blocks, choices, answerBlank, cols };
}

export const CIRCLED = CIRC;
