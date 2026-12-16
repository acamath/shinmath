'use client';
import { useState } from 'react';
import type { PublicProblem } from '@/lib/grade';
import DocView, { StaticTokens } from './DocView';
import { present, CIRCLED } from '@/lib/present';

export type Answer = { blanks: string[]; pairs: [number, number][]; choice: number[] };
export type Result = { correct: boolean; blanks?: boolean[] } | null;

const SYMBOLS = ['㉠', '㉡', '㉢', '㉣', '①', '②', '③', '④', '⑤', '<', '>', '=', '○', '×'];

/** 비 입력: '2:4' → '2 : 4' */
export const spaceRatio = (v: string) => v.replace(/\s*[:：∶]\s*/g, ' : ');

export function emptyAnswer(p: PublicProblem): Answer {
  return { blanks: p.blanks.map(() => ''), pairs: [], choice: [] };
}

export default function ProblemView({
  p, src, answer, setAnswer, result, locked,
}: {
  p: PublicProblem; src: string; answer: Answer; setAnswer: (a: Answer) => void; result: Result; locked: boolean;
}) {
  const [pick, setPick] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);

  const tapAnchor = (i: number) => {
    if (locked) return;
    if (pick === null) return setPick(i);
    if (pick === i) return setPick(null);
    const key = (a: number, b: number) => [a, b].sort((x, y) => x - y).join('-');
    const k = key(pick, i);
    const exists = answer.pairs.some(([a, b]) => key(a, b) === k);
    // 한 점에서 선은 하나만: 같은 점에서 나간 이전 선은 지움
    const pairs = exists
      ? answer.pairs.filter(([a, b]) => key(a, b) !== k)
      : [...answer.pairs.filter(([a, b]) => a !== pick && b !== pick && a !== i && b !== i), [pick, i] as [number, number]];
    setAnswer({ ...answer, pairs });
    setPick(null);
  };

  const insertSymbol = (sym: string) => {
    if (focus === null || locked) return;
    const blanks = [...answer.blanks];
    blanks[focus] = (blanks[focus] ?? '') + sym;
    setAnswer({ ...answer, blanks });
  };

  if (p.doc) {
    const pr = present(p);
    const setValue = (i: number, v: string) => { const blanks = [...answer.blanks]; blanks[i] = v; setAnswer({ ...answer, blanks }); };
    const mark = result?.blanks ? (result.blanks[0] ? ' ok' : ' no') : '';
    return (
      <div className="pv">
        <DocView p={{ ...p, doc: pr.doc }} values={answer.blanks} locked={locked} marks={result?.blanks} onFocus={setFocus} setValue={setValue}
          figPick={pr.figChoice}
          match={p.mode === 'match' && p.dots ? { pairs: answer.pairs, pick, tap: tapAnchor, remove: (j: number) => setAnswer({ ...answer, pairs: answer.pairs.filter((_, k) => k !== j) }), color: result ? (result.correct ? '#1a8f3c' : '#d62828') : '#4a2391' } : undefined} />
        {pr.choices && (
          <div className={`ml-choices c${pr.cols}`} role="radiogroup" aria-label="선지">
            {pr.choices.map((o, k) => {
              const m = pr.markers?.[k] ?? CIRCLED[k];
              const on = answer.blanks[0] === m;
              return (
                <button key={k} type="button" role="radio" aria-checked={on} disabled={locked}
                  className={`ml-choice${on ? ' on' + mark : ''}`} onClick={() => setValue(0, on ? '' : m)}>
                  <span className="ml-num">{m}</span> <StaticTokens tokens={o} />
                </button>
              );
            })}
          </div>
        )}
        {pr.answerRow && !pr.choices && (
          <div className="ml-ans">
            <b>답</b>
            <div className="ml-ansbox">
              {pr.answerRow.map((t, k) => {
                const cls = (i: number) => `ml-input${result?.blanks ? (result.blanks[i] ? ' ok' : ' no') : ''}`;
                const box = (i: number, small?: boolean) => (
                  <input key={i} className={cls(i) + (small ? ' sm' : '')} value={answer.blanks[i] ?? ''} disabled={locked} autoComplete="off"
                    inputMode={p.blanks[i]?.numeric ? 'decimal' : 'text'} aria-label="답" onFocus={() => setFocus(i)}
                    onChange={(e) => setValue(i, spaceRatio(e.target.value))} />
                );
                if ('fb' in t) return <span key={k} className="ml-frac">{box(t.fb[0], true)}<i />{box(t.fb[1], true)}</span>;
                if (!('b' in t)) return null;
                const i = t.b;
                if (p.blanks[i]?.frac) {
                  const [n, d] = (answer.blanks[i] ?? '').split('/');
                  const put = (nn: string, dd: string) => setValue(i, nn || dd ? `${nn}/${dd}` : '');
                  const c = cls(i) + ' sm';
                  return (
                    <span key={k} className="ml-frac">
                      <input className={c} value={n ?? ''} disabled={locked} inputMode="numeric" aria-label="분자" autoComplete="off" onChange={(e) => put(e.target.value.replace(/\//g, ''), d ?? '')} />
                      <i />
                      <input className={c} value={d ?? ''} disabled={locked} inputMode="numeric" aria-label="분모" autoComplete="off" onChange={(e) => put(n ?? '', e.target.value.replace(/\//g, ''))} />
                    </span>
                  );
                }
                return box(i);
              })}
            </div>
          </div>
        )}
        {p.mode === 'input' && !locked && !pr.choices && !pr.figChoice && p.blanks.some((b) => b.sym) && (
          <div className="pv-keys" aria-label="기호 넣기">
            {SYMBOLS.map((s) => (
              <button type="button" key={s} onMouseDown={(e) => e.preventDefault()} onClick={() => insertSymbol(s)}>{s}</button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="pv">
      <div className="pv-stage" style={{ aspectRatio: p.ratio ? String(p.ratio) : undefined }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="문제" draggable={false} />
        {p.mode === 'input' &&
          p.blanks.map((b, i) => (
            <input
              key={i}
              className={`pv-blank${result?.blanks ? (result.blanks[i] ? ' ok' : ' no') : ''}`}
              style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
              value={answer.blanks[i] ?? ''}
              inputMode={b.numeric ? 'decimal' : 'text'}
              disabled={locked}
              aria-label={`${i + 1}번째 칸`}
              autoComplete="off"
              onFocus={() => setFocus(i)}
              onChange={(e) => {
                const blanks = [...answer.blanks];
                blanks[i] = e.target.value;
                setAnswer({ ...answer, blanks });
              }}
            />
          ))}
        {p.mode === 'choice' &&
          p.options.map((o, i) => {
            const on = answer.choice.includes(i);
            return (
              <button
                key={i}
                type="button"
                className={`pv-opt${on ? ' on' : ''}`}
                style={{ left: `${o.x}%`, top: `${o.y}%`, width: `${o.w}%`, height: `${o.h}%` }}
                disabled={locked}
                aria-pressed={on}
                aria-label={`${i + 1}번째 괄호`}
                onClick={() => setAnswer({ ...answer, choice: on ? answer.choice.filter((c) => c !== i) : [...answer.choice, i] })}
              >
                {on ? '○' : ''}
              </button>
            );
          })}
        {p.mode === 'match' && (
          <svg className="pv-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
            {answer.pairs.map(([a, b], k) => (
              <g key={k}>
                <line x1={p.anchors[a][0]} y1={p.anchors[a][1]} x2={p.anchors[b][0]} y2={p.anchors[b][1]}
                  stroke={result ? (result.correct ? '#1a8f3c' : '#d62828') : '#4a2391'} strokeWidth={0.8} vectorEffect="non-scaling-stroke"
                  style={{ strokeWidth: 3 }} />
                {!locked && (
                  <line className="dv-hit" x1={p.anchors[a][0]} y1={p.anchors[a][1]} x2={p.anchors[b][0]} y2={p.anchors[b][1]} stroke="transparent"
                    vectorEffect="non-scaling-stroke" style={{ strokeWidth: 16 }}
                    onClick={() => setAnswer({ ...answer, pairs: answer.pairs.filter((_, j) => j !== k) })} />
                )}
              </g>
            ))}
          </svg>
        )}
        {p.mode === 'match' &&
          p.anchors.map(([x, y], i) => (
            <button key={i} type="button" className={`pv-dot${pick === i ? ' on' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}
              disabled={locked} aria-label={`${i + 1}번째 점`} onClick={() => tapAnchor(i)} />
          ))}
      </div>
      {p.mode === 'input' && !locked && (
        <div className="pv-keys" aria-label="기호 넣기">
          {SYMBOLS.map((s) => (
            <button type="button" key={s} onMouseDown={(e) => e.preventDefault()} onClick={() => insertSymbol(s)}>{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
