'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import { QUESTIONS, CONSENT_TEXT, GRADES, STUDY_KINDS, TARGET_YEAR, schoolSuffix } from '@/lib/questions';
import { submitInquiry, type SubmitState } from './actions';

type Edit = 'name' | 'grade' | 'school' | null;
const gradeNum = (g: string) => g.slice(1); // 초4 → 4

export default function ApplyForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitInquiry, {});
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [school, setSchool] = useState('');
  const [unassigned, setUnassigned] = useState(false);
  const [schoolDone, setSchoolDone] = useState(false);
  const [edit, setEdit] = useState<Edit>('name');
  const focusRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null);

  useEffect(() => { focusRef.current?.focus(); }, [edit]);

  const nameOk = name.trim().length > 0;
  // 처음 순서: 이름 → 학년 → 학교. 이후엔 누른 곳만 수정
  const step: Edit = !nameOk || edit === 'name' ? 'name' : !grade || edit === 'grade' ? 'grade' : !schoolDone || edit === 'school' ? 'school' : null;
  const complete = step === null;
  const level = schoolSuffix(grade); // 초등학교/중학교/고등학교

  const confirmName = () => { if (nameOk) setEdit(grade ? null : 'grade'); };
  const confirmSchool = (asUnassigned: boolean) => {
    if (!asUnassigned && !school.trim()) return;
    setUnassigned(asUnassigned);
    setSchoolDone(true);
    setEdit(null);
  };
  const enter = (fn: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); fn(); } // 한글 입력 중 Enter 무시
  };

  const Tok = ({ field, children }: { field: Exclude<Edit, null>; children: React.ReactNode }) => (
    <button type="button" className="tok" onClick={() => setEdit(field)} aria-label={`${children} 수정`}>{children}</button>
  );

  return (
    <form className="q" action={action}>
      <input type="hidden" name="student_name" value={name.trim()} />
      <input type="hidden" name="grade" value={grade} />
      <input type="hidden" name="school_name" value={unassigned ? '' : school.trim()} />
      <input type="hidden" name="school_undecided" value={unassigned ? 'yes' : ''} />

      {step === 'name' && !grade ? (
        <div className="field fade">
          <span className="label">학생 이름</span>
          <div className="inline-row">
            <input ref={(el) => { focusRef.current = el; }} type="text" value={name} maxLength={30} placeholder="홍길동" autoComplete="off"
              onChange={(e) => setName(e.target.value)} onKeyDown={enter(confirmName)} aria-label="학생 이름" />
            <button type="button" className="btn small" onClick={confirmName} disabled={!nameOk}>다음</button>
          </div>
        </div>
      ) : (
        <p className="sentence fade" aria-live="polite">
          {step === 'name' ? (
            <span className="inline-edit">
              <input ref={(el) => { focusRef.current = el; }} type="text" value={name} maxLength={30} size={Math.max(3, name.length + 1)}
                onChange={(e) => setName(e.target.value)} onKeyDown={enter(confirmName)} onBlur={confirmName} aria-label="학생 이름" />
            </span>
          ) : (
            <Tok field="name">{name.trim()}</Tok>
          )}{' '}
          학생은 {TARGET_YEAR}년에{' '}
          {step === 'grade' ? (
            <>
              <select ref={(el) => { focusRef.current = el; }} value={grade} aria-label="2027년 학년"
                onChange={(e) => { setGrade(e.target.value); setEdit(schoolDone ? null : 'school'); }}>
                <option value="" disabled>학년 선택</option>
                {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>{' '}
              {grade ? `${gradeNum(grade)}학년이 됩니다.` : '이(가) 됩니다.'}
            </>
          ) : step === 'school' ? (
            <>
              <span className="inline-edit">
                <input ref={(el) => { focusRef.current = el; }} type="text" value={school} maxLength={30} placeholder="학교 이름"
                  size={Math.max(5, school.length + 1)} onChange={(e) => setSchool(e.target.value)}
                  onKeyDown={enter(() => confirmSchool(false))} aria-label="학교 이름" />
              </span>
              {level}{' '}
              <Tok field="grade">{gradeNum(grade)}학년</Tok>이 됩니다.
              <span className="sentence-actions">
                <button type="button" className="btn small" onClick={() => confirmSchool(false)} disabled={!school.trim()}>확인</button>
                <button type="button" className="btn small ghost" onClick={() => confirmSchool(true)}>미배정</button>
              </span>
            </>
          ) : unassigned ? (
            <>
              <Tok field="grade">{level} {gradeNum(grade)}학년</Tok>이 되는데{' '}
              <Tok field="school">학교는 아직 배정되지 않았습니다.</Tok>
            </>
          ) : (
            <>
              <Tok field="school">{school.trim()}{level}</Tok>{' '}
              <Tok field="grade">{gradeNum(grade)}학년</Tok>이 됩니다.
            </>
          )}
        </p>
      )}

      {complete && (
        <div className="fade" style={{ display: 'grid', gap: 22 }}>
          <p className="muted" style={{ margin: '-12px 0 0' }}>밑줄 친 부분을 누르면 고칠 수 있어요.</p>
          {QUESTIONS.filter((q) => q.type === 'history' || q.type === 'tel' || q.type === 'textarea').map((q) => {
            if (q.type === 'history')
              return (
                <fieldset className="field history" key={q.id}>
                  <legend className="label">{q.label}</legend>
                  <div className="pick" role="group" aria-label={q.label}>
                    <div className="r head"><span />{STUDY_KINDS.map((k) => <span key={k}>{k}</span>)}</div>
                    {GRADES.map((g) => (
                      <div key={g} className={`r${/^(중1|고1)$/.test(g) ? ' sep' : ''}`}>
                        <span className="g">{g}</span>
                        {STUDY_KINDS.map((k) => (
                          <label key={k}>
                            <input type="checkbox" name="history" value={`${g} ${k}`} aria-label={`${g} ${k}`} />
                            <span className="dot" />
                          </label>
                        ))}
                      </div>
                    ))}
                  </div>
                </fieldset>
              );
            if (q.type === 'textarea')
              return (
                <label className="field" key={q.id}>
                  <span className="label">{q.label}</span>
                  <textarea name={q.id} placeholder={q.placeholder} maxLength={2000} />
                </label>
              );
            if (q.type === 'tel')
              return (
                <label className="field" key={q.id}>
                  <span className="label">{q.label}</span>
                  <input type="tel" name={q.id} placeholder={q.placeholder} required maxLength={20} inputMode="tel" autoComplete="tel" />
                </label>
              );
            return null;
          })}

          {/* 스팸 방지용: 사람은 보지 못하는 칸 */}
          <div className="hp" aria-hidden="true">
            <label>홈페이지<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
          </div>

          <div className="consent">
            <div>{CONSENT_TEXT}</div>
            <label><input type="checkbox" name="consent" value="yes" required /> 개인정보 수집·이용에 동의합니다</label>
          </div>

          {state.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn block" type="submit" disabled={pending}>{pending ? '보내는 중…' : '상담 신청하기'}</button>
        </div>
      )}
    </form>
  );
}
