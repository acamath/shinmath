'use client';
import { startTransition, useActionState, useState } from 'react';
import { CUSTOM_MAX, slotDays, slotTicks } from '@/lib/enroll';
import { GRADES } from '@/lib/questions';
import { DAYS, SLOTS } from '@/lib/schedule';
import PhoneInput from '../../apply/phone-input';
import { TimeSelect, UntilSelect } from './exception-fields';
import { addCustom, type CustomState } from './actions';

function Fields({ untils }: { untils: string[] }) {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [label, setLabel] = useState('');
  const [days, setDays] = useState<string[]>([]);
  const open = slotDays(label);
  return (
    <>
      <div className="row">
        <input type="text" name="student_name" aria-label="학생 이름" placeholder="학생 이름" maxLength={30} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} style={{ width: 130 }} />
        <input type="hidden" name="grade" value={grade} />
          <select aria-label="2027년 학년" value={grade} onChange={(e) => setGrade(e.target.value)} style={{ width: 'auto' }}>
            <option value="">학년</option>
            {GRADES.map((g) => <option key={g}>{g}</option>)}
          </select>
        <PhoneInput name="parent_phone" />
      </div>
      <div className="row">
        <input type="hidden" name="label" value={label} />
        <select aria-label="시간" value={label} style={{ width: 'auto' }}
          onChange={(e) => { setLabel(e.target.value); setDays(days.filter((d) => (slotDays(e.target.value) as string[]).includes(d))); }}>
          <option value="">시간</option>
          {SLOTS.map((s) => <option key={s.label} value={s.label}>{s.name} {s.time}</option>)}
        </select>
        {days.map((d) => <input key={d} type="hidden" name="day" value={d} />)}
        <span className="row" style={{ gap: 6 }} role="group" aria-label="요일">
          {DAYS.map((d) => (
            <button type="button" key={d} className={`gchip day${days.includes(d) ? ' on' : ''}`} aria-pressed={days.includes(d)} disabled={!(open as string[]).includes(d)}
              onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>{d}</button>
          ))}
        </span>
      </div>
      {slotTicks(label).length > 1 && (
        <div className="row">
          <TimeSelect key={label} label={label} />
          <UntilSelect options={untils} />
        </div>
      )}
    </>
  );
}

/** 상담으로 받은 학생을 요일별로 직접 넣는 칸 */
export default function CustomForm({ untils }: { untils: string[] }) {
  const [state, action, pending] = useActionState<CustomState, FormData>(addCustom, { saved: 0 });
  // action= 으로 보내면 오류가 났을 때 고른 값이 화면에서 지워져서 직접 보냄
  return (
    <form className="panel" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }}>
      <b>상담 학생 넣기 <span className="muted">(시간대마다 최대 {CUSTOM_MAX}명, 온라인 정원이 자동으로 줄어듭니다)</span></b>
      <Fields key={state.saved} untils={untils} />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.ok && <p className="ok" role="status">{state.ok}</p>}
      <div className="row"><button className="btn small" disabled={pending}>{pending ? '저장하는 중…' : '넣기'}</button></div>
    </form>
  );
}
