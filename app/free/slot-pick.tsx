'use client';
import { useEffect, useState } from 'react';
import { BLOCKED_SLOTS, FREE_DAYS, FREE_TIMES, hm, todayKST } from '@/lib/free';

/** 무료수업 시간표 (날짜 × 30분 칸) */
export default function SlotPick({ slots, onToggle, readOnly }: { slots: Record<string, number[]>; onToggle?: (day: string, i: number) => void; readOnly?: boolean }) {
  // 수업 전날 자정(한국 시간)이 지나면 그 날짜는 마감
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    if (readOnly) return;
    const tick = () => setToday(todayKST());
    tick();
    const id = setInterval(tick, 20000);
    return () => clearInterval(id);
  }, [readOnly]);
  const closed = (key: string) => !!today && key <= today;
  return (
    <fieldset className="field history">
      <legend className="label">무료수업 시간 <span className="hint">(한 칸 30분, 이어서 두 칸 1시간 · 여러 날 가능)</span></legend>
      <div className="pick free-pick" role="group" aria-label="무료수업 시간">
        <div className="r head"><span />{FREE_DAYS.map((d) => <span key={d.key}>{d.label}</span>)}</div>
        <div className="r sub"><span />{FREE_DAYS.map((d) => <span key={d.key}>{closed(d.key) ? '마감' : `${d.dow}요일`}</span>)}</div>
        {FREE_TIMES.map((t, i) => (
          <div key={t} className="r">
            <span className="g">{hm(t)}</span>
            {FREE_DAYS.map((d) => (
              <label key={d.key} className={closed(d.key) || (!readOnly && BLOCKED_SLOTS.has(`${d.key} ${t}`)) ? 'closed' : undefined}>
                <input type="checkbox" disabled={closed(d.key) || (!readOnly && BLOCKED_SLOTS.has(`${d.key} ${t}`))} name={readOnly ? undefined : 'free'} value={`${d.key} ${t}`} aria-label={`${d.label} ${hm(t)}`}
                  tabIndex={readOnly ? -1 : undefined} checked={(slots[d.key] ?? []).includes(i)} onChange={() => onToggle?.(d.key, i)} />
                <span className="dot" />
              </label>
            ))}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
