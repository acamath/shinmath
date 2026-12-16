'use client';
import { useRef, useState } from 'react';

/** 6칸 숫자 입력: 한 칸에 숫자 하나, 입력하면 다음 칸으로. 6칸이 다 차면 바로 제출 */
export default function OtpBoxes({ name = 'code' }: { name?: string }) {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function fill(start: number, text: string) {
    const nums = text.replace(/\D/g, '').slice(0, 6 - start).split('');
    if (!nums.length) return;
    const next = [...digits];
    nums.forEach((d, i) => { next[start + i] = d; });
    setDigits(next);
    const last = Math.min(start + nums.length, 5);
    refs.current[last]?.focus();
    if (next.every(Boolean)) {
      const form = refs.current[0]?.form;
      setTimeout(() => form?.requestSubmit(), 0);
    }
  }

  return (
    <div className="otp">
      <input type="hidden" name={name} value={digits.join('')} />
      {digits.map((d, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} className="otp-box"
          type="text" inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={6} value={d} autoFocus={i === 0} aria-label={`${i + 1}번째 숫자`}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '');
            if (!v) { const next = [...digits]; next[i] = ''; setDigits(next); return; }
            fill(i, v.length > 1 && d ? v.replace(d, '') || v : v);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !d && i > 0) {
              e.preventDefault();
              const next = [...digits]; next[i - 1] = ''; setDigits(next);
              refs.current[i - 1]?.focus();
            } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => { e.preventDefault(); fill(i, e.clipboardData.getData('text')); }}
        />
      ))}
    </div>
  );
}
