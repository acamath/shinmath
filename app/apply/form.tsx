'use client';
import { useActionState } from 'react';
import { QUESTIONS, CONSENT_TEXT } from '@/lib/questions';
import { submitInquiry, type SubmitState } from './actions';

export default function ApplyForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitInquiry, {});
  return (
    <form className="q" action={action}>
      {QUESTIONS.map((q) => (
        <div className="field" key={q.id}>
          {q.type === 'radio' || q.type === 'checkbox' ? (
            <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
              <legend className="label" style={{ padding: 0, fontWeight: 600 }}>
                {q.label}
                {q.required && <span className="req">*</span>}
                {q.hint && <span className="hint"> · {q.hint}</span>}
              </legend>
              <div className="chips">
                {q.options.map((opt, i) => (
                  <label key={opt}>
                    <input type={q.type} name={q.id} value={opt} required={q.required && q.type === 'radio' && i === 0 ? true : undefined} />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <label style={{ display: 'grid', gap: 8 }}>
              <span className="label" style={{ fontWeight: 600 }}>
                {q.label}
                {q.required && <span className="req">*</span>}
              </span>
              {q.type === 'textarea' ? (
                <textarea name={q.id} placeholder={'placeholder' in q ? q.placeholder : undefined} maxLength={2000} />
              ) : (
                <input
                  type={q.type}
                  name={q.id}
                  placeholder={'placeholder' in q ? q.placeholder : undefined}
                  required={q.required}
                  maxLength={q.type === 'tel' ? 20 : 60}
                  inputMode={q.type === 'tel' ? 'tel' : undefined}
                  autoComplete={q.type === 'tel' ? 'tel' : 'off'}
                />
              )}
            </label>
          )}
        </div>
      ))}

      {/* 스팸 방지용: 사람은 보지 못하는 칸 */}
      <div className="hp" aria-hidden="true">
        <label>홈페이지<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div className="consent">
        <strong>개인정보 수집·이용 동의</strong>
        <div>{CONSENT_TEXT}</div>
        <label><input type="checkbox" name="consent" value="yes" required /> 동의합니다 (필수)</label>
      </div>

      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn block" type="submit" disabled={pending}>{pending ? '보내는 중…' : '상담 신청하기'}</button>
    </form>
  );
}
