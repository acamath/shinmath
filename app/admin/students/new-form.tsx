'use client';
import { useActionState } from 'react';
import { GRADES } from '@/lib/questions';
import { createStudent } from './actions';

export default function NewStudent() {
  const [state, action, pending] = useActionState(createStudent, {} as { error?: string; ok?: string });
  return (
    <form action={action} className="panel">
      <strong>학생 등록</strong>
      <div className="row">
        <input name="name" placeholder="이름" style={{ flex: 1, minWidth: 120 }} required maxLength={30} />
        <select name="grade" defaultValue="" required style={{ width: 'auto' }}>
          <option value="" disabled>현재 학년</option>
          {GRADES.map((g) => <option key={g}>{g}</option>)}
        </select>
        <button className="btn small" disabled={pending}>등록하고 번호 만들기</button>
      </div>
      {state.error && <p className="error">{state.error}</p>}
      {state.ok && <p className="notice" style={{ margin: 0 }}>{state.ok} (이 번호를 학생에게 보내 주세요)</p>}
    </form>
  );
}
