'use client';
import { useActionState, useState } from 'react';
import { QUESTIONS, CONSENT_TEXT, GRADES, STUDY_KINDS, TARGET_YEAR, josa } from '@/lib/questions';
import { submitInquiry, type SubmitState } from './actions';

export default function ApplyForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitInquiry, {});
  const [grade, setGrade] = useState('');
  return (
    <form className="q" action={action}>
      {QUESTIONS.map((q) => {
        if (q.type === 'grade')
          return (
            <div className="field" key={q.id}>
              <span className="label">학년<span className="req">*</span></span>
              <div className="grade-line">
                <span>{TARGET_YEAR}년도에</span>
                <select name="grade" required value={grade} onChange={(e) => setGrade(e.target.value)}>
                  <option value="" disabled>선택</option>
                  {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <span>{grade ? josa(grade) : '이(가)'} 됩니다.</span>
              </div>
            </div>
          );
        if (q.type === 'history')
          return (
            <fieldset className="field history" key={q.id}>
              <legend className="label">{q.label}{q.hint && <span className="hint"> · {q.hint}</span>}</legend>
              <div className="grid-scroll">
                <table className="pick">
                  <thead><tr><th /> {STUDY_KINDS.map((k) => <th key={k}>{k}</th>)}</tr></thead>
                  <tbody>
                    {GRADES.map((g) => (
                      <tr key={g}>
                        <th>{g}</th>
                        {STUDY_KINDS.map((k) => (
                          <td key={k}>
                            <label>
                              <input type="checkbox" name="history" value={`${g} ${k}`} aria-label={`${g} ${k}`} />
                              <span>✓</span>
                            </label>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </fieldset>
          );
        return (
          <label className="field" key={q.id}>
            <span className="label">{q.label}{q.required && <span className="req">*</span>}</span>
            {q.type === 'textarea' ? (
              <textarea name={q.id} placeholder={q.placeholder} maxLength={2000} />
            ) : (
              <input
                type={q.type}
                name={q.id}
                placeholder={q.placeholder}
                required={q.required}
                maxLength={q.type === 'tel' ? 20 : 60}
                inputMode={q.type === 'tel' ? 'tel' : undefined}
                autoComplete={q.type === 'tel' ? 'tel' : 'off'}
              />
            )}
          </label>
        );
      })}

      {/* 스팸 방지용: 사람은 보지 못하는 칸 */}
      <div className="hp" aria-hidden="true">
        <label>홈페이지<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div className="consent">
        <div>{CONSENT_TEXT}</div>
        <label><input type="checkbox" name="consent" value="yes" required /> 개인정보 수집·이용에 동의합니다 (필수)</label>
      </div>

      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn block" type="submit" disabled={pending}>{pending ? '보내는 중…' : '상담 신청하기'}</button>
    </form>
  );
}
