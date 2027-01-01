'use client';
import Link from 'next/link';
import { startTransition, useActionState, useState } from 'react';
import { CLASSES } from '@/lib/schedule';
import { BOOK_NOTE, ENROLL_CONSENT, JUST_FULL, WAIT_NOTE } from '@/lib/enroll';
import ScheduleTables from '../schedule/tables';
import PhoneInput from '../apply/phone-input';
import StudentSentence from '../apply/student-sentence';
import CourseSummary from './summary';
import PinField from './pin-field';
import { submitEnroll, type EnrollState } from './actions';

/** 1) 시간표·수강료를 보고 수업 고르기 → 2) 학생 정보 적고 신청 */
export default function EnrollForm({ full: initialFull }: { full: string[] }) {
  const [state, action, pending] = useActionState<EnrollState, FormData>(submitEnroll, {});
  const [course, setCourse] = useState<string[]>([]);
  const [next, setNext] = useState(false);
  const [started, setStarted] = useState(false); // 수업을 다시 고르러 가도 적어 둔 내용은 그대로
  const [message, setMessage] = useState('');
  const [agree, setAgree] = useState(false);
  const full = state.full ?? initialFull;
  const waiting = course.filter((c) => full.includes(c));
  const go = (v: boolean) => { setNext(v); if (v) setStarted(true); window.scrollTo(0, 0); };

  // action= 으로 보내면 오류가 났을 때 고른 값이 화면에서 지워져서 직접 보냄
  return (
    <form className="q" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }}>
      {course.map((c) => <input key={c} type="hidden" name="course" value={c} />)}
      {waiting.map((c) => <input key={c} type="hidden" name="waiting" value={c} />)}

      <div className="enroll-step" hidden={next}>
        <p className="enroll-guide">시간표에서 원하는 수업을 눌러 주세요.</p>
        <ScheduleTables picked={course} showSum={false} full={full}
          onPick={(c) => setCourse(course.includes(c) ? course.filter((x) => x !== c) : CLASSES.filter((x) => x === c || course.includes(x)))} />
        {course.length > 0 && <CourseSummary courses={course} waiting={waiting} />}
        <button type="button" className="btn block" disabled={!course.length} onClick={() => go(true)}>시간표와 수강료를 확인했습니다</button>
      </div>

      {started && (
        <div className="enroll-step" hidden={!next}>
          <div className="field">
            <span className="label">신청할 수업 <button type="button" className="reset-btn" onClick={() => go(false)}>수업 바꾸기</button></span>
            <CourseSummary courses={course} waiting={waiting} />
            {waiting.length > 0 && <p className="book-note">{WAIT_NOTE}</p>}
            <p className="book-note">{BOOK_NOTE}</p>
          </div>
          <StudentSentence>
            <div className="fade" style={{ display: 'grid', gap: 22 }}>
              <label className="field">
                <span className="label">학부모 연락처</span>
                <PhoneInput name="parent_phone" />
              </label>
              <PinField name="pin" />
              <label className="field">
                <span className="label">선생님께 하고 싶은 말</span>
                <textarea name="message" maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
              </label>
              <div className="hp" aria-hidden="true">
                <label>홈페이지<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
              </div>
              <div className="consent">
                <div>{ENROLL_CONSENT}</div>
                <label><input type="checkbox" name="consent" value="yes" required checked={agree} onChange={(e) => setAgree(e.target.checked)} /> 개인정보 수집·이용에 동의합니다</label>
              </div>
              {state.error && <p className="error" role="alert">{state.error}</p>}
              {state.full && <p className="error" role="alert">{JUST_FULL}</p>}
              {state.dup && <p className="error" role="alert">이미 신청하셨습니다. <Link href="/enroll/check">신청 확인·변경</Link>에서 바꿀 수 있습니다.</p>}
              <button className="btn block" type="submit" disabled={pending}>{pending ? '보내는 중…' : '정규수업을 신청합니다'}</button>
            </div>
          </StudentSentence>
        </div>
      )}
    </form>
  );
}
