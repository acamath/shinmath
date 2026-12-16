'use client';
import { useActionState } from 'react';
import { verifyMfa } from '../actions';

export default function MfaForm({ factorId }: { factorId: string }) {
  const [state, action, pending] = useActionState(verifyMfa, {} as { error?: string });
  return (
    <form className="q mfa-form" action={action}>
      <input type="hidden" name="factorId" value={factorId} />
      <input className="mfa-code" type="text" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
        maxLength={6} required autoFocus aria-label="인증 앱 6자리 숫자" />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn block" disabled={pending}>{pending ? '확인 중…' : '확인'}</button>
    </form>
  );
}
