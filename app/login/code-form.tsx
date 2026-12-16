'use client';
import { useActionState } from 'react';
import OtpBoxes from './otp-boxes';
import { signInWithCode } from './actions';

export default function CodeForm() {
  const [state, action, pending] = useActionState(signInWithCode, {} as { error?: string; at?: number });
  return (
    <form className="q mfa-form" action={action}>
      <OtpBoxes key={state.at ?? 0} />
      {pending && <p className="lead" style={{ textAlign: 'center' }}>확인 중…</p>}
      {state.error && !pending && <p className="error" role="alert" style={{ textAlign: 'center' }}>{state.error}</p>}
    </form>
  );
}
