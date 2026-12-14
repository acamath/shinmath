'use client';
import type { DocBlock, DocLine, Token } from '@/lib/grade';
import type { PublicProblem } from '@/lib/grade';

type Props = {
  p: PublicProblem;
  values: string[];
  setValue: (i: number, v: string) => void;
  onFocus: (i: number) => void;
  marks?: boolean[];
  locked: boolean;
  match?: { pairs: [number, number][]; pick: number | null; tap: (i: number) => void; color: string };
};

function BlankInput({ i, p, values, setValue, onFocus, marks, locked, style, className }: Props & { i: number; style?: React.CSSProperties; className?: string }) {
  const b = p.blanks[i];
  const mark = marks ? (marks[i] ? ' ok' : ' no') : '';
  return (
    <input
      className={`dv-blank${className ?? ''}${mark}`}
      style={style ?? { width: `${Math.max(2.4, (b?.len ?? 2) * 0.72 + 1.3)}em` }}
      value={values[i] ?? ''}
      inputMode={b?.numeric ? 'decimal' : 'text'}
      disabled={locked}
      aria-label={`${i + 1}번째 칸`}
      autoComplete="off"
      onFocus={() => onFocus(i)}
      onChange={(e) => setValue(i, e.target.value)}
    />
  );
}

/** 빈칸 없는 토큰 (선지 등) */
export function StaticTokens({ tokens }: { tokens: Token[] }) {
  return (
    <>
      {tokens.map((t, k) =>
        's' in t ? <span key={k}>{t.s}</span>
        : 'f' in t ? <span key={k} className="dv-frac"><span>{t.f[0]}</span><span>{t.f[1]}</span></span>
        : 'box' in t ? <span key={k} className="dv-sq" /> : null)}
    </>
  );
}

function Tok({ t, ...props }: Props & { t: Token }) {
  if ('s' in t) return <>{t.s}</>;
  if ('gap' in t) return <span style={{ display: 'inline-block', width: `${t.gap}em` }} />;
  if ('box' in t) return <span className="dv-sq" />;
  if ('f' in t)
    return (
      <span className="dv-frac">
        <span>{t.f[0] || <span className="dv-sq" />}</span>
        <span>{t.f[1] || <span className="dv-sq" />}</span>
      </span>
    );
  if ('fb' in t)
    return (
      <span className="dv-frac dv-fracin">
        <span><BlankInput i={t.fb[0]} {...props} /></span>
        <span><BlankInput i={t.fb[1]} {...props} /></span>
      </span>
    );
  return <BlankInput i={t.b} {...props} />;
}

function Line({ l, ...props }: Props & { l: DocLine }) {
  return (
    <div className={`dv-line${l.right ? ' right' : ''}`} style={l.indent ? { paddingLeft: `${l.indent}%` } : undefined}>
      {l.tokens.map((t, k) => <Tok key={k} t={t} {...props} />)}
    </div>
  );
}

function Blocks({ doc, bandBase, ...props }: Props & { doc: DocBlock[]; bandBase: number }) {
  let band = bandBase - 1;
  return (
    <>
      {doc.map((b, k) => {
        if (b.t === 'line') return <Line key={k} l={b} {...props} />;
        if (b.t === 'frame') return <div key={k} className={`dv-frame${b.cloze ? ' cloze' : ''}`}>{b.lines.map((l, j) => <Line key={j} l={l} {...props} />)}</div>;
        if (b.t === 'table')
          return (
            <div key={k} className="dv-tablewrap" style={b.left ? { paddingLeft: `${Math.min(b.left, 12)}%` } : undefined}>
              <table className="dv-table">
                <tbody>
                  {b.rows.map((row, r) => (
                    <tr key={r}>
                      {row.map((c, j) => (
                        <td key={j} colSpan={c.cs} rowSpan={c.rs} className={c.h ? 'h' : undefined}>
                          {c.tokens.map((t, n) => <Tok key={n} t={t} {...props} />)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        band++;
        const me = band;
        return (
          <div key={k} className="dv-fig" style={{ width: `${(b.wpt / (b.fs ?? 12.9)).toFixed(2)}em`, marginLeft: `${b.left}%` }}>
            <div dangerouslySetInnerHTML={{ __html: b.svg }} />
            {props.match && props.p.dots && props.p.dots[0]?.band === me && (
              <>
                <svg className="dv-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {props.match.pairs.map(([a, c], j) => {
                    const A = props.p.dots![a], C = props.p.dots![c];
                    return <line key={j} x1={A.x} y1={A.y} x2={C.x} y2={C.y} stroke={props.match!.color} vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2.5 }} />;
                  })}
                </svg>
                {props.p.dots.map((d, j) => (
                  <button key={j} type="button" className={`dv-dot${props.match!.pick === j ? ' on' : ''}`} style={{ left: `${d.x}%`, top: `${d.y}%` }}
                    disabled={props.locked} aria-label={`${j + 1}번째 점`} onClick={() => props.match!.tap(j)}><i /></button>
                ))}
              </>
            )}
            {props.p.blanks.map((bl, i) =>
              bl.pos && 'band' in bl.pos && bl.pos.band === me ? (
                <BlankInput key={i} i={i} {...props} className=" ov"
                  style={{ left: `${bl.pos.x}%`, top: `${bl.pos.y}%`, width: `${bl.pos.w}%`, height: `${bl.pos.h}%` }} />
              ) : null,
            )}
          </div>
        );
      })}
    </>
  );
}

/** 글자 + 선그림 문항 */
export default function DocView(props: Props) {
  const { p } = props;
  return (
    <div className="dv">
      {p.context && (
        <div className="dv-ctx">
          <Blocks doc={p.context} bandBase={-1000} {...props} />
        </div>
      )}
      <Blocks doc={p.doc!} bandBase={0} {...props} />
    </div>
  );
}
