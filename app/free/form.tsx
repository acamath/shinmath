'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import { GRADES, TARGET_YEAR } from '@/lib/questions';
import { FREE_DAYS, FREE_TIMES, hm } from '@/lib/free';
import HistoryPick from '../apply/history-pick';
import { submitFree, type FreeState } from './actions';

export default function FreeForm() {
  const [state, action, pending] = useActionState<FreeState, FormData>(submitFree, {});
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [edit, setEdit] = useState<'name' | 'grade' | null>('name');
  const [slots, setSlots] = useState<Record<string, number[]>>({}); // 날짜별 고른 칸 번호(최대 2칸 = 1시간)
  const [ph, setPh] = useState(['', '']);
  const nameRef = useRef<HTMLInputElement>(null);
  const p1 = useRef<HTMLInputElement>(null);
  const p2 = useRef<HTMLInputElement>(null);

  useEffect(() => { if (edit === 'name') nameRef.current?.focus(); }, [edit]);

  const nameOk = name.trim().length > 0;
  const step = !nameOk || edit === 'name' ? 'name' : !grade || edit === 'grade' ? 'grade' : null;
  const confirmName = () => { if (nameOk) setEdit(grade ? null : 'grade'); };

  // 한 날짜에 30분(1칸) 또는 1시간(이어진 2칸). 붙은 칸을 누르면 1시간, 떨어진 칸을 누르면 그 칸으로 바뀜
  const toggle = (day: string, i: number) => {
    const cur = slots[day] ?? [];
    let next: number[];
    if (cur.includes(i)) next = cur.filter((x) => x !== i);
    else if (cur.length === 1 && Math.abs(cur[0] - i) === 1) next = [cur[0], i].sort((a, b) => a - b);
    else next = [i];
    setSlots({ ...slots, [day]: next });
  };

  return (
    <form className="q" action={action}>
      <input type="hidden" name="student_name" value={name.trim()} />
      <input type="hidden" name="grade" value={grade} />

      {step === 'name' && !grade ? (
        <div className="field fade">
          <span className="label">학생 이름</span>
          <div className="inline-row">
            <input ref={nameRef} type="text" value={name} maxLength={30} autoComplete="off" aria-label="학생 이름"
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); confirmName(); } }} />
            <button type="button" className="btn small" onClick={confirmName} disabled={!nameOk}>다음</button>
          </div>
        </div>
      ) : (
        <>
          <p className="sentence fade" aria-live="polite">
            <span className="nw"><button type="button" className="tok" onClick={() => setEdit('name')}>{name.trim()}</button> 학생은</span>{' '}
            <span className="nw">{TARGET_YEAR}년에</span>{' '}
            <span className="nw">
              {grade ? <button type="button" className="tok" onClick={() => setEdit('grade')}>{grade}</button> : <span className="blank">학년</span>}
              {/[2459]$/.test(grade) ? '가' : '이'} 됩니다.
            </span>
          </p>
          {step === 'name' && (
            <div className="panel-in fade">
              <div className="inline-row">
                <input ref={nameRef} type="text" value={name} maxLength={30} autoComplete="off" aria-label="학생 이름"
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); confirmName(); } }} />
                <button type="button" className="btn small" onClick={confirmName} disabled={!nameOk}>확인</button>
              </div>
            </div>
          )}
          {step === 'grade' && (
            <div className="panel-in fade" role="group" aria-label="2027년 학년 선택">
              {['초', '중', '고'].map((lv) => (
                <div className="grade-chips" key={lv}>
                  {GRADES.filter((g) => g.startsWith(lv)).map((g) => (
                    <button type="button" key={g} className={`gchip${g === grade ? ' on' : ''}`}
                      onClick={() => { setGrade(g); setEdit(null); }}>{g}</button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {step === null && (
        <div className="fade" style={{ display: 'grid', gap: 22 }}>
          <fieldset className="field history">
            <legend className="label">무료수업 시간 <span className="hint">(한 칸 30분, 이어서 두 칸 1시간 · 여러 날 가능)</span></legend>
            <div className="pick free-pick" role="group" aria-label="무료수업 시간">
              <div className="r head"><span />{FREE_DAYS.map((d) => <span key={d.key}>{d.label}</span>)}</div>
              <div className="r sub"><span />{FREE_DAYS.map((d) => <span key={d.key}>{d.dow}요일</span>)}</div>
              {FREE_TIMES.map((t, i) => (
                <div key={t} className="r">
                  <span className="g">{hm(t)}</span>
                  {FREE_DAYS.map((d) => {
                    const on = (slots[d.key] ?? []).includes(i);
                    return (
                      <label key={d.key}>
                        <input type="checkbox" name="free" value={`${d.key} ${t}`} aria-label={`${d.label} ${hm(t)}`}
                          checked={on} onChange={() => toggle(d.key, i)} />
                        <span className="dot" />
                      </label>
                    );
                  })}
                </div>
              ))}
            </div>
          </fieldset>

          <HistoryPick label="현재까지 했던 수학공부" />

          <label className="field">
            <span className="label">학부모 연락처</span>
            <span className="phone3">
              <b>010</b><i>-</i>
              <input ref={p1} type="text" required minLength={3} maxLength={4} inputMode="numeric" pattern="[0-9]{3,4}" aria-label="가운데 네 자리"
                value={ph[0]} onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); setPh([v, ph[1]]); if (v.length === 4) p2.current?.focus(); }} />
              <i>-</i>
              <input ref={p2} type="text" required minLength={4} maxLength={4} inputMode="numeric" pattern="[0-9]{4}" aria-label="끝 네 자리"
                value={ph[1]} onChange={(e) => setPh([ph[0], e.target.value.replace(/\D/g, '').slice(0, 4)])}
                onKeyDown={(e) => { if (e.key === 'Backspace' && !ph[1]) p1.current?.focus(); }} />
              <input type="hidden" name="parent_phone" value={`010${ph[0]}${ph[1]}`} />
            </span>
          </label>

          <div className="hp" aria-hidden="true">
            <label>홈페이지<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
          </div>

          {state.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn block" type="submit" disabled={pending}>{pending ? '저장하는 중…' : '저장'}</button>
        </div>
      )}
    </form>
  );
}
