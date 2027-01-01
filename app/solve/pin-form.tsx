'use client';
import { useActionState, useState } from 'react';
import { pinLogin } from './actions';

type Login = (prev: { error?: string }, form: FormData) => Promise<{ error?: string }>;

export default function PinForm({ title = '문제풀이', login = pinLogin }: { title?: string; login?: Login }) {
  const [state, action, pending] = useActionState(login, {} as { error?: string });
  const [pin, setPin] = useState('');
  const press = (d: string) => setPin((p) => (d === '←' ? p.slice(0, -1) : (p + d).slice(0, 6)));
  return (
    <form action={action} className="pin">
      <h1 className="page">{title}</h1>
      <p className="muted" style={{ textAlign: 'center', margin: 0 }}>선생님께 받은 번호 6자리</p>
      <input type="hidden" name="pin" value={pin} />
      <div className="pin-dots" aria-label={`입력한 자리 ${pin.length}개`}>
        {Array.from({ length: 6 }, (_, i) => <span key={i} className={i < pin.length ? 'on' : ''}>{pin[i] ?? ''}</span>)}
      </div>
      <div className="pin-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←'].map((d, i) =>
          d ? <button type="button" key={i} onClick={() => press(d)} aria-label={d === '←' ? '지우기' : d}>{d}</button> : <span key={i} />)}
      </div>
      {state.error && <p className="error" role="alert" style={{ textAlign: 'center' }}>{state.error}</p>}
      <button className="btn block" disabled={pin.length !== 6 || pending}>{pending ? '확인 중…' : '들어가기'}</button>
    </form>
  );
}
