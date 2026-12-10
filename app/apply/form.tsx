'use client';
import { useActionState, useState } from 'react';
import { QUESTIONS, CONSENT_TEXT, GRADES, STUDY_KINDS, TARGET_YEAR, josa, schoolSuffix } from '@/lib/questions';
import { submitInquiry, type SubmitState } from './actions';

export default function ApplyForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitInquiry, {});
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [undecided, setUndecided] = useState(false);
  return (
    <form className="q" action={action}>
      {QUESTIONS.map((q) => {
        if (q.id === 'student_name')
          return (
            <div className="field" key={q.id}>
              <label className="field">
                <span className="label">학생 이름<span className="req">*</span></span>
                <input type="text" name="student_name" required maxLength={30} placeholder="홍길동" autoComplete="off"
                  value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <div className="grade-line">
                <span><b>{name.trim() || '○○○'}</b> 학생은 {TARGET_YEAR}년에</span>
                <select name="grade" required value={grade} onChange={(e) => setGrade(e.target.value)} aria-label="2027년 학년">
                  <option value="" disabled>학년</option>
                  {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <span>{grade ? josa(grade) : '이(가)'} 됩니다.</span>
              </div>
            </div>
          );
        if (q.type === 'grade') return null;
        if (q.type === 'school')
          return (
            <div className="field" key={q.id}>
              <span className="label">학교</span>
              <div className="school-line">
                <input type="text" name="school_name" maxLength={30} placeholder={undecided ? '' : '○○'} disabled={undecided}
                  aria-label="학교 이름" autoComplete="off" />
                <span className="suffix">{schoolSuffix(grade)}</span>
                <label className="mini-chip">
                  <input type="checkbox" name="school_undecided" value="yes" checked={undecided} onChange={(e) => setUndecided(e.target.checked)} />
                  <span>미정</span>
                </label>
              </div>
            </div>
          );
        if (q.type === 'history')
          return (
            <fieldset className="field history" key={q.id}>
              <legend className="label">{q.label}</legend>
              <table className="pick">
                <thead><tr><th />{STUDY_KINDS.map((k) => <th key={k}>{k}</th>)}</tr></thead>
                <tbody>
                  {GRADES.map((g) => (
                    <tr key={g} className={/^(중1|고1)$/.test(g) ? 'gap' : undefined}>
                      <th>{g}</th>
                      {STUDY_KINDS.map((k) => (
                        <td key={k}>
                          <label>
                            <input type="checkbox" name="history" value={`${g} ${k}`} aria-label={`${g} ${k}`} />
                            <span className="dot" />
                          </label>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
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
