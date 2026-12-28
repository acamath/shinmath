'use client';
import { useEffect, useRef, useState } from 'react';
import { GRADES, TARGET_YEAR, schoolSuffix } from '@/lib/questions';

type Edit = 'name' | 'grade' | 'school' | null;
const gradeNum = (g: string) => g.slice(1); // 초4 → 4

/** 문장형 학생 정보 입력(이름 → 학년 → 학교). 입학 상담·정규수업 신청 공용. 다 채우면 children 을 보여 줌 */
export default function StudentSentence({ children }: { children: React.ReactNode }) {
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
    <>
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

      {step === null && children}
    </>
  );
}
