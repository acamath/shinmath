'use client';
import { useActionState } from 'react';
import OtpBoxes from './otp-boxes';
import { signInWithCode } from './actions';

export default function CodeForm() {
  const [state, action, pending] = useActionState(signInWithCode, {} as { error?: string });
  return (
    <form className="q mfa-form" action={action}>
      <OtpBoxes />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn block" disabled={pending}>{pending ? '확인 중…' : '들어가기'}</button>
    </form>
  );
}
