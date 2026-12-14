'use client';
import { useState, useTransition } from 'react';
import ProblemView, { emptyAnswer, type Answer, type Result } from '@/components/ProblemView';
import type { PublicProblem } from '@/lib/grade';
import { previewGrade } from './actions';

const MODE: Record<string, string> = { input: '빈칸', match: '선잇기', choice: '고르기', self: '자기채점' };

export default function Preview({ problems, answers }: { problems: PublicProblem[]; answers: Record<string, string> }) {
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Answer | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [showAns, setShowAns] = useState(false);
  const [pending, start] = useTransition();
  const p = problems[i];
  if (!p) return <p className="muted">문항이 없어요.</p>;
  const answer = ans ?? emptyAnswer(p);
  const go = (k: number) => { setI(k); setAns(null); setResult(null); setShowAns(false); };

  return (
    <div className="runner">
      <div className="run-top">
        <strong>{i + 1}번 · {MODE[p.mode]}</strong>
        <span className="muted">{i + 1} / {problems.length}</span>
      </div>
      <div className="nums">
        {problems.map((q, k) => (
          <button key={q.id} className={`num ${k === i ? 'on' : ''} ${q.mode === 'self' ? 'self' : ''}`} onClick={() => go(k)}>{k + 1}</button>
        ))}
      </div>
      <ProblemView key={p.id} p={p} src={`/solve/img/${encodeURIComponent(p.id)}?k=q`} answer={answer}
        setAnswer={setAns} result={result} locked={pending || !!result} />
      {result && <div className={`verdict ${result.correct ? 'ok' : 'no'}`}>{result.correct ? '정답' : '오답'}</div>}
      <p className="muted">등록된 정답: {answers[p.id] || '(없음)'}</p>
      {showAns && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ans-img" src={`/solve/img/${encodeURIComponent(p.id)}?k=a`} alt="정답과 풀이" />
      )}
      <div className="run-actions">
        <button className="btn ghost" disabled={i === 0} onClick={() => go(i - 1)}>이전</button>
        {p.mode !== 'self' && !result && (
          <button className="btn" disabled={pending} onClick={() => start(async () => {
            const r = await previewGrade(p.id, answer);
            if (!('error' in r)) setResult(r);
          })}>채점해 보기</button>
        )}
        {result && <button className="btn ghost" onClick={() => { setAns(null); setResult(null); }}>다시</button>}
        <button className="btn ghost" onClick={() => setShowAns(!showAns)}>{showAns ? '정답 닫기' : '정답 보기'}</button>
        <button className="btn" disabled={i === problems.length - 1} onClick={() => go(i + 1)}>다음</button>
      </div>
    </div>
  );
}
