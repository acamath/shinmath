'use client';
import { useState, useTransition } from 'react';
import { CLASSES } from '@/lib/schedule';
import { BOOK_NOTE, WAIT_NOTE } from '@/lib/enroll';
import ScheduleTables from '../../schedule/tables';
import CourseSummary from '../summary';
import { lookupEnroll, saveEnroll, type Enrollment } from './actions';

export default function EnrollCheckForm() {
  const [name, setName] = useState('');
  const [last4, setLast4] = useState('');
  const [saved, setSaved] = useState<Enrollment | null>(null);
  const [course, setCourse] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [pending, start] = useTransition();

  const look = () => start(async () => {
    setError('');
    const r = await lookupEnroll(name, last4);
    if (!r.ok) { setError(r.error); return; }
    setSaved(r);
    setCourse(r.course);
    setMessage(r.message);
  });

  const save = () => start(async () => {
    if (!saved) return;
    setError(''); setMsg('');
    const r = await saveEnroll(name, last4, course, message, saved.full);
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

  const changed = course.join() !== saved.course.join() || message.trim() !== saved.message.trim();
  // 이미 자리가 있는 반은 마감으로 보이지 않게
  const closed = saved.full.filter((c) => !saved.course.includes(c) || saved.waiting.includes(c));
  const pick = (c: string) => {
    setMsg('');
    setCourse(course.includes(c) ? course.filter((x) => x !== c) : CLASSES.filter((x) => x === c || course.includes(x)));
  };

  return (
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
  );
}
