'use client';
import { FREE_DAYS, FREE_TIMES, hm } from '@/lib/free';

/** 무료수업 시간표 (날짜 × 30분 칸) */
export default function SlotPick({ slots, onToggle, readOnly }: { slots: Record<string, number[]>; onToggle?: (day: string, i: number) => void; readOnly?: boolean }) {
  return (
    <fieldset className="field history">
      <legend className="label">무료수업 시간 <span className="hint">(한 칸 30분, 이어서 두 칸 1시간 · 여러 날 가능)</span></legend>
      <div className="pick free-pick" role="group" aria-label="무료수업 시간">
        <div className="r head"><span />{FREE_DAYS.map((d) => <span key={d.key}>{d.label}</span>)}</div>
        <div className="r sub"><span />{FREE_DAYS.map((d) => <span key={d.key}>{d.dow}요일</span>)}</div>
        {FREE_TIMES.map((t, i) => (
          <div key={t} className="r">
            <span className="g">{hm(t)}</span>
            {FREE_DAYS.map((d) => (
              <label key={d.key}>
                <input type="checkbox" name={readOnly ? undefined : 'free'} value={`${d.key} ${t}`} aria-label={`${d.label} ${hm(t)}`}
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
