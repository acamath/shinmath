'use client';
import { useActionState } from 'react';
import OtpBoxes from '../otp-boxes';
import { verifyMfa } from '../actions';

export default function MfaForm({ factorId }: { factorId: string }) {
  const [state, action, pending] = useActionState(verifyMfa, {} as { error?: string; at?: number });
  return (
    <form className="q mfa-form" action={action}>
      <input type="hidden" name="factorId" value={factorId} />
      <OtpBoxes key={state.at ?? 0} />
      {pending && <p className="lead" style={{ textAlign: 'center' }}>확인 중…</p>}
      {state.error && !pending && <p className="error" role="alert" style={{ textAlign: 'center' }}>{state.error}</p>}
    </form>
  );
}
