'use client';
import { useState, useTransition } from 'react';
import ProblemView, { emptyAnswer, type Answer } from '@/components/ProblemView';
import type { PublicProblem } from '@/lib/grade';
import { setReview } from './actions';

const MODE: Record<string, string> = { input: '빈칸', match: '선잇기', choice: '고르기', self: '자기채점' };

export default function Card({ p, label, answer, review: r0, note: n0 }: { p: PublicProblem; label: string; answer: string; review: 'ok' | 'fix' | null; note: string }) {
  const [ans, setAns] = useState<Answer>(emptyAnswer(p));
  const [review, setR] = useState(r0);
  const [note, setNote] = useState(n0);
  const [saved, setSaved] = useState(n0);
  const [showAns, setShowAns] = useState(false);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const save = (rv: 'ok' | 'fix' | null, nt = note) => start(async () => {
    const res = await setReview(p.id, rv, nt);
    if ('error' in res && res.error) return setErr(res.error);
    setErr(''); setR(rv); setSaved(nt);
  });
  return (
    <article className={`db-card${review ? ' ' + review : ''}${p.mode === 'self' ? ' self' : ''}`} id={p.id}>
      <header className="db-card-head">
        <b>{label}</b>
        <span className="db-tag">{MODE[p.mode]}</span>
        {p.mode === 'self' && <span className="db-tag off">학생에게 안 나옴</span>}
        <span className="db-id">{p.id}</span>
        <div className="db-btns">
          <button className={`db-ok${review === 'ok' ? ' on' : ''}`} disabled={pending} title="괜찮음" onClick={() => save(review === 'ok' ? null : 'ok')}>✓ 괜찮음</button>
          <button className={`db-fix${review === 'fix' ? ' on' : ''}`} disabled={pending} title="수정필요" onClick={() => save(review === 'fix' ? null : 'fix')}>✎ 수정필요</button>
        </div>
      </header>
      <div className="db-body">
        <ProblemView p={p} src={`/solve/img/${encodeURIComponent(p.id)}?k=q`} answer={ans} setAnswer={setAns} result={null} locked={false} />
      </div>
      <footer className="db-foot">
        <button className="db-link" onClick={() => setShowAns(!showAns)}>{showAns ? '정답 닫기' : '정답'}</button>
        {showAns && <span className="db-answer">{answer || '(없음)'}</span>}
        {review === 'fix' && (
          <span className="db-note">
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="무엇을 고칠지 (예: 표가 깨짐, 그림이 작음)" aria-label="수정 메모"
              onKeyDown={(e) => { if (e.key === 'Enter') save('fix'); }} />
            <button disabled={pending || note === saved} onClick={() => save('fix')}>저장</button>
          </span>
        )}
        {err && <span className="error">{err}</span>}
      </footer>
      {showAns && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ans-img" src={`/solve/img/${encodeURIComponent(p.id)}?k=a`} alt="정답과 풀이" loading="lazy" />
      )}
    </article>
  );
}
