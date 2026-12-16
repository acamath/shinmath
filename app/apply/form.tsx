'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import { QUESTIONS, CONSENT_TEXT, GRADES, STUDY_KINDS, TARGET_YEAR, schoolSuffix } from '@/lib/questions';
import { submitInquiry, type SubmitState } from './actions';


type Edit = 'name' | 'grade' | 'school' | null;
const gradeNum = (g: string) => g.slice(1); // 초4 → 4

export default function ApplyForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitInquiry, {});
  const [ph, setPh] = useState(['', '']);
  const p1 = useRef<HTMLInputElement>(null);
  const p2 = useRef<HTMLInputElement>(null);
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
            <input ref={(el) => { focusRef.current = el; }} type="text" value={name} maxLength={30} autoComplete="off"
              onChange={(e) => setName(e.target.value)} onKeyDown={enter(confirmName)} aria-label="학생 이름" />
            <button type="button" className="btn small" onClick={confirmName} disabled={!nameOk}>다음</button>
          </div>
        </div>
      ) : (
        <>
          <p className="sentence fade" aria-live="polite">
            <span className="nw"><Tok field="name">{name.trim() || '이름'}</Tok> 학생은</span>{' '}
            <span className="nw">{TARGET_YEAR}년에</span>{' '}
            {!grade ? (
              <span className="nw"><span className="blank">학년</span>이 됩니다.</span>
            ) : (
              <>
                {!unassigned || step === 'school' ? (
                  <span className="nw">
                    {step === 'school' ? <span className="blank">{school.trim() || '○○'}{level}</span> : <Tok field="school">{school.trim()}{level}</Tok>}
                  </span>
                ) : null}{' '}
                <span className="nw">
                  <Tok field="grade">{unassigned && step !== 'school' ? `${level} ` : ''}{gradeNum(grade)}학년</Tok>이 됩니다.
                </span>
                {unassigned && step !== 'school' && (
                  <span className="line2"><Tok field="school">학교는 아직 배정되지 않았습니다.</Tok></span>
                )}
              </>
            )}
          </p>

          {step === 'name' && (
            <div className="panel-in fade">
              <div className="inline-row">
                <input ref={(el) => { focusRef.current = el; }} type="text" value={name} maxLength={30} autoComplete="off"
                  onChange={(e) => setName(e.target.value)} onKeyDown={enter(confirmName)} aria-label="학생 이름" />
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
                      onClick={() => { setGrade(g); setEdit(schoolDone ? null : 'school'); }}>{g}</button>
                  ))}
                </div>
              ))}
            </div>
          )}

          {step === 'school' && (
            <div className="panel-in fade">
              <div className="school-line">
                <input ref={(el) => { focusRef.current = el; }} type="text" value={school} maxLength={30}
                  onChange={(e) => setSchool(e.target.value)} onKeyDown={enter(() => confirmSchool(false))} aria-label="학교 이름" autoComplete="off" />
                <span className="suffix">{level}</span>
              </div>
              <div className="two-btn">
                <button type="button" className="btn" onClick={() => confirmSchool(false)} disabled={!school.trim()}>확인</button>
                <button type="button" className="btn ghost" onClick={() => confirmSchool(true)}>아직 미배정</button>
              </div>
            </div>
          )}
        </>
      )}

      {complete && (
        <div className="fade" style={{ display: 'grid', gap: 22 }}>
          {QUESTIONS.filter((q) => q.type === 'history' || q.type === 'tel' || q.type === 'textarea').map((q) => {
            if (q.type === 'history')
              return (
                <fieldset className="field history" key={q.id}>
                  <legend className="label">{q.label} <span className="hint">(중복체크가능)</span></legend>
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
                  <textarea name={q.id} maxLength={2000} />
                </label>
              );
            if (q.type === 'tel')
              return (
                <label className="field" key={q.id}>
                  <span className="label">{q.label}</span>
                  <span className="phone3">
                    <b>010</b><i>-</i>
                    <input ref={p1} type="text" required minLength={3} maxLength={4} inputMode="numeric" pattern="[0-9]{3,4}" aria-label="가운데 네 자리"
                      value={ph[0]} onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); setPh([v, ph[1]]); if (v.length === 4) p2.current?.focus(); }} />
                    <i>-</i>
                    <input ref={p2} type="text" required minLength={4} maxLength={4} inputMode="numeric" pattern="[0-9]{4}" aria-label="끝 네 자리"
                      value={ph[1]} onChange={(e) => setPh([ph[0], e.target.value.replace(/\D/g, '').slice(0, 4)])}
                      onKeyDown={(e) => { if (e.key === 'Backspace' && !ph[1]) p1.current?.focus(); }} />
                    <input type="hidden" name={q.id} value={`010-${ph[0]}-${ph[1]}`} />
                  </span>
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
          <button className="btn block" type="submit" disabled={pending}>{pending ? '보내는 중…' : '선생님께 위의 사항을 전달하겠습니다'}</button>
        </div>
      )}
    </form>
  );
}
