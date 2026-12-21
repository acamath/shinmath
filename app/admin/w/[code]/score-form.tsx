'use client';
import { useActionState, useState } from 'react';
import { saveScore } from './actions';

export type Item = { no: number; part: string; book: string; grade?: string; term?: number; unit?: string; page?: number; num?: number; round?: number; answer?: string };

function source(it: Item) {
  const sem = it.grade && it.term ? `${it.grade}-${it.term}` : it.grade ?? '';
  return [it.book, sem, it.unit, it.round ? `${it.round}회` : '', it.page ? `p.${it.page}` : '', it.num ? `${it.num}번` : ''].filter(Boolean).join(' · ');
}

export default function ScoreForm({ code, items, results, memo }: { code: string; items: Item[]; results: Record<string, string>; memo: string }) {
  const [marks, setMarks] = useState<Record<string, string>>(results);
  const [state, action, pending] = useActionState(saveScore.bind(null, code), {} as { ok?: boolean; error?: string });
  const score = Object.values(marks).filter((v) => v === 'O').length;
  const parts = [...new Set(items.map((i) => i.part))];
  return (
    <form action={action}>
      <p style={{ fontSize: 20, margin: '8px 0 16px' }}>점수 <b>{score}</b> / {items.length} <span className="muted">(채점 {Object.keys(marks).length}문항)</span></p>
      {parts.map((p) => (
        <div key={p} style={{ marginBottom: 18 }}>
          <h2 style={{ margin: '0 0 8px' }}>{p}</h2>
          <table className="table">
            <tbody>
              {items.filter((i) => i.part === p).map((it) => (
                <tr key={it.no}>
                  <td style={{ width: 36, fontWeight: 700 }}>{it.no}</td>
                  <td>
                    <div className="muted">{source(it)}</div>
                    {it.answer ? <div>정답 <b>{it.answer}</b></div> : null}
                  </td>
                  <td style={{ width: 120, whiteSpace: 'nowrap' }}>
                    {(['O', 'X'] as const).map((v) => (
                      <label key={v} style={{ marginRight: 6 }}>
                        <input type="radio" name={`q${it.no}`} value={v} checked={marks[it.no] === v}
                          onChange={() => setMarks({ ...marks, [it.no]: v })} style={{ display: 'none' }} />
                        <span className={`btn small ${marks[it.no] === v ? (v === 'O' ? 'ok' : 'no') : 'ghost'}`} style={{ minWidth: 44, textAlign: 'center' }}>{v}</span>
                      </label>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <label className="muted" htmlFor="memo">메모</label>
      <textarea id="memo" name="memo" defaultValue={memo} rows={3} style={{ width: '100%', marginBottom: 12 }} />
      <div className="row">
        <button className="btn" disabled={pending}>{pending ? '저장 중…' : '점수 저장'}</button>
        {state.ok && <span className="muted" style={{ marginLeft: 10 }}>저장했습니다</span>}
        {state.error && <span className="error" style={{ marginLeft: 10 }}>{state.error}</span>}
      </div>
    </form>
  );
}
