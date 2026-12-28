'use client';
import { useActionState, useState } from 'react';
import { QUESTIONS, CONSENT_TEXT } from '@/lib/questions';
import HistoryPick from './history-pick';
import PhoneInput from './phone-input';
import StudentSentence from './student-sentence';
import { submitInquiry, type SubmitState } from './actions';
import ScheduleTables from '../schedule/tables';
import { CLASSES } from '@/lib/schedule';

export default function ApplyForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitInquiry, {});
  const [course, setCourse] = useState<string[]>([]); // 여러 반 고를 수 있음

  return (
    <form className="q" action={action}>
      <StudentSentence>
        <div className="fade" style={{ display: 'grid', gap: 22 }}>
          {QUESTIONS.filter((q) => q.type === 'history' || q.type === 'course' || q.type === 'tel' || q.type === 'textarea').map((q) => {
            if (q.type === 'history') return <HistoryPick key={q.id} label={q.label} />;
            if (q.type === 'course')
              return (
                <fieldset className="field course" key={q.id}>
                  <legend className="label">{q.label} <span className="hint">(중복선택가능)</span></legend>
                  <ScheduleTables headings={false} picked={course}
                    onPick={(c) => setCourse(course.includes(c) ? course.filter((x) => x !== c) : CLASSES.filter((x) => x === c || course.includes(x)))} />
                  {course.map((c) => <input key={c} type="hidden" name="course" value={c} />)}
                </fieldset>
              );
            if (q.type === 'textarea')
              return (
                <label className="field" key={q.id}>
                  <span className="label">{q.label}</span>
                  <textarea name={q.id} maxLength={2000} placeholder={q.placeholder} />
                </label>
              );
            if (q.type === 'tel')
              return (
                <label className="field" key={q.id}>
                  <span className="label">{q.label}</span>
                  <PhoneInput name={q.id} />
                </label>
              );
            return null;
          })}

          {/* 스팸 방지용: 사람은 보지 못하는 칸 */}
          <div className="hp" aria-hidden="true">
            <label>홈페이지<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
          </div>

          <div className="consent">
            <div>{CONSENT_TEXT}</div>
            <label><input type="checkbox" name="consent" value="yes" required /> 개인정보 수집·이용에 동의합니다</label>
          </div>

          {state.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn block" type="submit" disabled={pending}>{pending ? '보내는 중…' : '선생님께 위의 사항을 전달하겠습니다'}</button>
        </div>
      </StudentSentence>
    </form>
  );
}
