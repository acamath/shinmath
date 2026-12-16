'use client';
import { useActionState } from 'react';
import OtpBoxes from '../otp-boxes';
import { verifyMfa } from '../actions';

export default function MfaForm({ factorId }: { factorId: string }) {
  const [state, action, pending] = useActionState(verifyMfa, {} as { error?: string });
  return (
    <form className="q mfa-form" action={action}>
      <input type="hidden" name="factorId" value={factorId} />
      <OtpBoxes />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn block" disabled={pending}>{pending ? '확인 중…' : '확인'}</button>
    </form>
  );
}
