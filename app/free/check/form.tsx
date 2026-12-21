'use client';
import { useState, useTransition } from 'react';
import { formatFree, fromPicked, toPicked, toggleSlot } from '@/lib/free';
import SlotPick from '../slot-pick';
import { lookupFree, saveFree } from './actions';

export default function CheckForm() {
  const [name, setName] = useState('');
  const [last4, setLast4] = useState('');
  const [found, setFound] = useState<{ name: string; last4: string; saved: string[] } | null>(null);
  const [slots, setSlots] = useState<Record<string, number[]>>({});
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [pending, start] = useTransition();

  const look = () => start(async () => {
    setError(''); setMsg('');
    const r = await lookupFree(name, last4);
    if (!r.ok) { setError(r.error); return; }
    setFound({ name: name.trim(), last4, saved: r.free });
    setSlots(toPicked(r.free));
  });

  const picked = fromPicked(slots);
  const changed = found && picked.join() !== [...found.saved].sort().join();

  const save = () => start(async () => {
    if (!found) return;
    setError(''); setMsg('');
    const r = await saveFree(found.name, found.last4, picked);
    if (!r.ok) { setError(r.error ?? ''); return; }
    setFound({ ...found, saved: picked });
    setMsg('변경되었습니다.');
  });

  if (!found) {
    return (
      <form className="q" onSubmit={(e) => { e.preventDefault(); look(); }}>
        <label className="field">
          <span className="label">학생 이름</span>
          <input type="text" value={name} maxLength={30} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">학부모 연락처 끝 4자리</span>
          <span className="phone3">
            <b>010</b><i>-</i><b className="muted">●●●●</b><i>-</i>
            <input type="text" inputMode="numeric" maxLength={4} aria-label="끝 네 자리" value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          </span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn block" type="submit" disabled={pending || !name.trim() || last4.length !== 4}>{pending ? '찾는 중…' : '확인'}</button>
      </form>
    );
  }

  return (
    <div className="q">
      <p className="sentence fade">
        <span className="nw"><span className="tok">{found.name}</span> 학생의</span> <span className="nw">무료수업 시간</span>
      </p>
      <p className="free-now">{formatFree(found.saved) || '없음'}</p>
      <SlotPick slots={slots} onToggle={(d, i) => { setMsg(''); setSlots(toggleSlot(slots, d, i)); }} />
      {error && <p className="error" role="alert">{error}</p>}
      {msg && <p className="ok" role="status">{msg}</p>}
      <button className="btn block" type="button" onClick={save} disabled={pending || !changed || !picked.length}>
        {pending ? '저장하는 중…' : '변경 저장'}
      </button>
    </div>
  );
}
