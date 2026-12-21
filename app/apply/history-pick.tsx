'use client';
import { useState } from 'react';
import { GRADES, STUDY_KINDS, SEMESTERS } from '@/lib/questions';

/** '현재까지 했던 수학공부' 표 (상담 질문지·무료수업 신청 공용) */
export default function HistoryPick({ label, initial, readOnly, onChange }: { label: string; initial?: string[]; readOnly?: boolean; onChange?: (v: string[]) => void }) {
  const [hist, setHist] = useState<Set<string>>(new Set(initial));
  // 체크하면 같은 과목의 앞 학년·학기도 모두 체크, 체크된 칸을 누르면 그 칸만 해제
  const toggleHist = (gi: number, k: string, si: number) => {
    if (readOnly) return;
    const key = `${GRADES[gi]} ${k} ${SEMESTERS[si]}`;
    const next = new Set(hist);
    if (next.has(key)) next.delete(key);
    else
      GRADES.forEach((g, i) => SEMESTERS.forEach((sem, j) => {
        if (i < gi || (i === gi && j <= si)) next.add(`${g} ${k} ${sem}`);
      }));
    setHist(next);
    onChange?.([...next]);
  };
  return (
    <fieldset className="field history">
      <legend className="label">{label} <span className="hint">(중복체크가능)</span>
        {!readOnly && hist.size > 0 && (
          <button type="button" className="reset-btn" onClick={() => { setHist(new Set()); onChange?.([]); }}>초기화</button>
        )}
      </legend>
      <div className="pick" role="group" aria-label={label}>
        <div className="r head"><span />{STUDY_KINDS.map((k) => <span key={k}>{k}</span>)}</div>
        <div className="r sub"><span />{STUDY_KINDS.map((k) => <span key={k}>{SEMESTERS.map((sem) => <i key={sem}>{sem}학기</i>)}</span>)}</div>
        {GRADES.map((g, gi) => (
          <div key={g} className={`r${/^(중1|고1)$/.test(g) ? ' sep' : ''}`}>
            <span className="g">{g}</span>
            {STUDY_KINDS.map((k) => (
              <span key={k} className="semi">
                {SEMESTERS.map((sem, si) => {
                  const v = `${g} ${k} ${sem}`;
                  return (
                    <label key={sem}>
                      <input type="checkbox" name={readOnly ? undefined : 'history'} tabIndex={readOnly ? -1 : undefined} value={v} aria-label={`${g} ${k} ${sem}학기`}
                        checked={hist.has(v)} onChange={() => toggleHist(gi, k, si)} />
                      <span className="dot" />
                    </label>
                  );
                })}
              </span>
            ))}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
