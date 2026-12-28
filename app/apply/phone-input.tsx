'use client';
import { useRef, useState } from 'react';

/** 학부모 연락처 칸: 010 - [    ] - [    ] */
export default function PhoneInput({ name }: { name: string }) {
  const [ph, setPh] = useState(['', '']);
  const p1 = useRef<HTMLInputElement>(null);
  const p2 = useRef<HTMLInputElement>(null);
  return (
    <span className="phone3">
      <b>010</b><i>-</i>
      <input ref={p1} type="text" required minLength={3} maxLength={4} inputMode="numeric" pattern="[0-9]{3,4}" aria-label="가운데 네 자리"
        value={ph[0]} onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); setPh([v, ph[1]]); if (v.length === 4) p2.current?.focus(); }} />
      <i>-</i>
      <input ref={p2} type="text" required minLength={4} maxLength={4} inputMode="numeric" pattern="[0-9]{4}" aria-label="끝 네 자리"
        value={ph[1]} onChange={(e) => setPh([ph[0], e.target.value.replace(/\D/g, '').slice(0, 4)])}
        onKeyDown={(e) => { if (e.key === 'Backspace' && !ph[1]) p1.current?.focus(); }} />
      <input type="hidden" name={name} value={`010-${ph[0]}-${ph[1]}`} />
    </span>
  );
}
