'use client';
import { useActionState, useMemo, useState } from 'react';
import { createAssignments } from './actions';

type Set = { grade: string; term: number; book: string; unit_no: number; unit: string; kind: string; round: number; n: number; auto_n: number; ids: string[] };
type St = { id: string; name: string; grade: string };

const title = (s: Set) => `${s.grade}-${s.term} ${s.book.replace('개념플러스유형 ', '')} ${s.unit}${s.kind === 'final' ? '' : s.kind === 'essay' ? ' 서술형' : ` ${s.round}회`}`;

export default function AssignForm({ students, sets }: { students: St[]; sets: Set[] }) {
  const [state, action, pending] = useActionState(createAssignments, {} as { error?: string; ok?: string });
  const books = useMemo(() => [...new Set(sets.map((s) => `${s.grade}-${s.term} ${s.book}`))], [sets]);
  const [book, setBook] = useState(books[0] ?? '');
  const shown = sets.filter((s) => `${s.grade}-${s.term} ${s.book}` === book);
  return (
    <form action={action} className="q">
      <fieldset className="panel" style={{ margin: 0 }}>
        <legend className="label">1. 학생</legend>
        <div className="chips">
          {students.map((s) => (
            <label key={s.id}><input type="checkbox" name="student" value={s.id} /><span>{s.name} <small>{s.grade}</small></span></label>
          ))}
        </div>
      </fieldset>
      <fieldset className="panel" style={{ margin: 0 }}>
        <legend className="label">2. 문제 묶음</legend>
        <select value={book} onChange={(e) => setBook(e.target.value)}>
          {books.map((b) => <option key={b}>{b}</option>)}
        </select>
        <div className="set-list">
          {shown.map((s) => (
            <label key={s.ids[0]} className="set-item">
              <input type="checkbox" name="set" value={JSON.stringify({ title: title(s), ids: s.ids })} />
              <span>{s.unit} {s.kind === 'final' ? '' : s.kind === 'essay' ? '서술형' : `${s.round}회`}</span>
              <small className="muted">{s.n}문제 (자동채점 {s.auto_n})</small>
            </label>
          ))}
        </div>
        <label className="row"><input type="checkbox" name="together" value="yes" /> 고른 묶음을 숙제 하나로 합치기</label>
      </fieldset>
      <label className="field"><span className="label">3. 마감일 (선택)</span><input type="date" name="due" style={{ width: 'auto' }} /></label>
      {state.error && <p className="error">{state.error}</p>}
      {state.ok && <p className="notice">{state.ok}</p>}
      <button className="btn" disabled={pending}>숙제 내기</button>
    </form>
  );
}
