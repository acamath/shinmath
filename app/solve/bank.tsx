'use client';
import { useState } from 'react';
import { startBank } from './actions';

export type Unit = { grade: string; term: number; unit_no: number; unit: string; n: number };

const GRADES = ['초1', '초2', '초3', '초4', '초5', '초6'];

export default function Bank({ units, defaultGrade }: { units: Unit[]; defaultGrade: string }) {
  const [grade, setGrade] = useState(GRADES.includes(defaultGrade) ? defaultGrade : '초1');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [count, setCount] = useState(20);
  const [busy, setBusy] = useState(false);
  const key = (u: Unit) => `${u.grade}|${u.term}|${u.unit_no}`;
  const mine = units.filter((u) => u.grade === grade);
  const toggle = (k: string) => setSel((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const chosen = units.filter((u) => sel.has(key(u)));
  const total = chosen.reduce((a, u) => a + u.n, 0);

  return (
    <form action={startBank} onSubmit={() => setBusy(true)} className="bank">
      <div className="bank-head">
        <div className="bank-title"><h1>문제풀이</h1><span>한 문제씩 풀기</span></div>
        <div className="bank-go">
          <select name="count" value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label="문제 수">
            {[10, 20, 30, 50].map((c) => <option key={c} value={c}>{c}문제</option>)}
          </select>
          <button className="bank-start" disabled={!sel.size || busy}>{busy ? '준비 중…' : 'START'}</button>
        </div>
      </div>

      <div className="bank-tabs" role="tablist">
        {GRADES.map((g) => (
          <button type="button" key={g} role="tab" aria-selected={g === grade} className={g === grade ? 'on' : ''} onClick={() => setGrade(g)}>
            {g.replace('초', '')}학년
          </button>
        ))}
      </div>

      <div className="bank-panel">
        <div className="bank-bar">
          <strong>단원선택</strong>
          <span className="muted">{sel.size ? `${sel.size}단원 · ${total}문제 중 ${Math.min(count, total)}문제` : ''}</span>
          <span style={{ flex: 1 }} />
          <button type="button" className="bank-small" onClick={() => setSel((s) => new Set([...s, ...mine.map(key)]))}>전체 선택</button>
          <button type="button" className="bank-small" onClick={() => setSel(new Set())}>선택 해제</button>
        </div>
        {[1, 2].map((t) => {
          const list = mine.filter((u) => u.term === t);
          if (!list.length) return null;
          return (
            <div key={t} className="bank-group">
              <div className="bank-gname">{grade.replace('초', '')}-{t} ({t}학기)</div>
              <div className="bank-grid">
                {list.map((u) => (
                  <label key={key(u)} className="bank-unit">
                    <input type="checkbox" name="u" value={key(u)} checked={sel.has(key(u))} onChange={() => toggle(key(u))} />
                    <span>{u.unit}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
        {!mine.length && <p className="muted" style={{ padding: 16 }}>아직 이 학년 문제가 없어요.</p>}
      </div>
      {/* 다른 학년 탭에서 고른 단원도 함께 보냄 */}
      {[...sel].filter((k) => !k.startsWith(grade + '|')).map((k) => <input key={k} type="hidden" name="u" value={k} />)}
    </form>
  );
}
