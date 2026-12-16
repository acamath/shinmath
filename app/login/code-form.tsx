'use client';
import { useActionState } from 'react';
import { signInWithCode } from './actions';

export default function CodeForm() {
  const [state, action, pending] = useActionState(signInWithCode, {} as { error?: string });
  return (
    <form className="q mfa-form" action={action}>
      <input className="mfa-code" type="text" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
        maxLength={6} required autoFocus aria-label="인증 앱 6자리 숫자" />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn block" disabled={pending}>{pending ? '확인 중…' : '들어가기'}</button>
    </form>
  );
}
