'use client';
import { useState } from 'react';

/** 확인·변경 비밀번호: 연락처 끝 4자리 그대로 또는 직접 정한 4자리. name 칸에 직접 정한 번호(아니면 빈 값)가 담김 */
export default function PinField({ name, initial = false, onChange }: { name?: string; initial?: boolean; onChange?: (own: boolean, pin: string) => void }) {
  const [own, setOwn] = useState(initial);
  const [pin, setPin] = useState('');
  const set = (o: boolean, p: string) => { setOwn(o); setPin(p); onChange?.(o, p); };
  return (
    <fieldset className="field pin">
      <legend className="label">신청 확인·변경 비밀번호</legend>
      <label><input type="radio" checked={!own} onChange={() => set(false, '')} /> 연락처 끝 4자리</label>
      <label><input type="radio" checked={own} onChange={() => set(true, '')} /> 직접 정하기</label>
      {own && (
        <span className="row"><input type="text" inputMode="numeric" autoComplete="off" required={!!name} minLength={4} maxLength={4} pattern="[0-9]{4}" aria-label="새 비밀번호 4자리"
          value={pin} onChange={(e) => set(true, e.target.value.replace(/\D/g, '').slice(0, 4))} /> <span className="hint">선생님도 볼 수 있습니다.</span></span>
      )}
      {name && <input type="hidden" name={name} value={own ? pin || '-' : ''} />}
    </fieldset>
  );
}
