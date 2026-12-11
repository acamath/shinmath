'use client';
import { useActionState } from 'react';
import { signIn } from './actions';

export default function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, {} as { error?: string });
  return (
    <form className="q" action={action}>
      {next && <input type="hidden" name="next" value={next} />}
      <label className="field"><span className="label">이메일</span><input type="email" name="email" required autoComplete="email" /></label>
      <label className="field"><span className="label">비밀번호</span><input type="password" name="password" required autoComplete="current-password" /></label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn block" disabled={pending}>{pending ? '확인 중…' : '로그인'}</button>
    </form>
  );
}
