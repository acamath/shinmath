'use client';
import { useState, useTransition } from 'react';
import { CLASSES } from '@/lib/schedule';
import { BOOK_NOTE, WAIT_NOTE } from '@/lib/enroll';
import ScheduleTables from '../../schedule/tables';
import CourseSummary from '../summary';
import PinField from '../pin-field';
import { lookupEnroll, saveEnroll, savePin, type Enrollment } from './actions';

export default function EnrollCheckForm() {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [saved, setSaved] = useState<Enrollment | null>(null);
  const [course, setCourse] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [pending, start] = useTransition();

  const look = () => start(async () => {
    setError('');
    const r = await lookupEnroll(name, code);
    if (!r.ok) { setError(r.error); return; }
    setSaved(r);
    setCourse(r.course);
    setMessage(r.message);
  });

  const save = () => start(async () => {
    if (!saved) return;
    setError(''); setMsg('');
    const r = await saveEnroll(name, code, course, message, saved.full);
    if (!r.ok) { setError(r.error); if (r.full) setSaved({ ...saved, full: r.full }); return; }
    setSaved({ ...saved, course, waiting: r.waiting, full: r.full, message: message.trim() });
    setMsg('변경되었습니다.');
  });

  if (!saved) {
    return (
      <form className="q" onSubmit={(e) => { e.preventDefault(); look(); }}>
        <label className="field">
          <span className="label">학생 이름</span>
          <input type="text" value={name} maxLength={30} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">비밀번호 4자리 <span className="hint">(따로 정하지 않으셨으면 학부모 연락처 끝 4자리)</span></span>
          <input type="text" inputMode="numeric" maxLength={4} autoComplete="off" aria-label="비밀번호 4자리" className="pin4" value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn block" type="submit" disabled={pending || !name.trim() || code.length !== 4}>{pending ? '찾는 중…' : '확인'}</button>
      </form>
    );
  }

  const changed = course.join() !== saved.course.join() || message.trim() !== saved.message.trim();
  // 이미 자리가 있는 반은 마감으로 보이지 않게
  const closed = saved.full.filter((c) => !saved.course.includes(c) || saved.waiting.includes(c));
  const pick = (c: string) => {
    setMsg('');
    setCourse(course.includes(c) ? course.filter((x) => x !== c) : CLASSES.filter((x) => x === c || course.includes(x)));
  };

  return (
    <>
    <form className="q" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <p className="sentence fade">
        <span className="nw"><span className="tok">{name.trim()}</span> 학생이</span> <span className="nw">신청한 수업</span>
      </p>
      <div className="field">
        <CourseSummary courses={saved.course} waiting={saved.waiting} />
        <p className="book-note">{BOOK_NOTE}</p>
      </div>
      {saved.open ? (
        <>
          <fieldset className="field course">
            <legend className="label">수업 바꾸기 <span className="hint">(중복선택가능)</span></legend>
            <ScheduleTables headings={false} picked={course} onPick={pick} full={closed} showSum={false} />
            {course.some((c) => closed.includes(c)) && <p className="book-note">{WAIT_NOTE}</p>}
          </fieldset>
          {course.length > 0 && course.join() !== saved.course.join() && (
            <div className="field">
              <span className="label">바꿀 수업</span>
              <CourseSummary courses={course} waiting={course.filter((c) => closed.includes(c))} />
            </div>
          )}
          <label className="field">
            <span className="label">선생님께 하고 싶은 말</span>
            <textarea value={message} maxLength={2000} onChange={(e) => { setMsg(''); setMessage(e.target.value); }} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          {msg && <p className="ok" role="status">{msg}</p>}
          <button className="btn block" type="submit" disabled={pending || !changed || !course.length}>{pending ? '저장하는 중…' : '변경 저장'}</button>
        </>
      ) : (
        <p>수업을 바꾸시려면 선생님께 연락해 주세요.</p>
      )}
    </form>
    <PinChange name={name} code={code} own={saved.ownPin} onSaved={(c, own) => { setCode(c); setSaved({ ...saved, ownPin: own }); }} />
    </>
  );
}

/** 비밀번호 바꾸기 (수업 변경 기간이 지나도 됨) */
function PinChange({ name, code, own, onSaved }: { name: string; code: string; own: boolean; onSaved: (code: string, own: boolean) => void }) {
  const [next, setNext] = useState({ own, pin: '' });
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [pending, start] = useTransition();
  const ready = next.own ? next.pin.length === 4 : own;
  return (
    <form className="q pin-change" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        setError(''); setOk(false);
        const r = await savePin(name, code, next.own ? next.pin : '');
        if (!r.ok) { setError(r.error); return; }
        setOk(true);
        onSaved(r.code, next.own);
      });
    }}>
      <PinField initial={own} onChange={(o, pin) => { setNext({ own: o, pin }); setOk(false); }} />
      {error && <p className="error" role="alert">{error}</p>}
      {ok && <p className="ok" role="status">비밀번호를 바꿨습니다.</p>}
      <div className="row"><button className="btn small" type="submit" disabled={pending || !ready}>{pending ? '저장하는 중…' : '비밀번호 저장'}</button></div>
    </form>
  );
}
