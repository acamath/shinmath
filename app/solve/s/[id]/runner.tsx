'use client';
import { useState, useTransition } from 'react';
import ProblemView, { emptyAnswer, type Answer, type Result } from '@/components/ProblemView';
import type { Given, PublicProblem } from '@/lib/grade';
import { finishSession, submitAnswer } from '../../actions';

type Done = Record<string, { given: Given; result: { correct: boolean; blanks?: boolean[] } }>;

const toAnswer = (p: PublicProblem, g?: Given): Answer => ({
  blanks: g?.blanks ?? p.blanks.map(() => ''), pairs: g?.pairs ?? [], choice: g?.choice ?? [],
});

export default function Runner({ sid, title, problems, done: initial }: { sid: string; title: string; problems: PublicProblem[]; done: Done }) {
  const first = problems.findIndex((p) => !initial[p.id]);
  const [i, setI] = useState(first === -1 ? problems.length - 1 : first);
  const [done, setDone] = useState<Done>(initial);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [showAns, setShowAns] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const p = problems[i];
  const d = done[p.id];
  const answer = answers[p.id] ?? toAnswer(p, d?.given);
  const result: Result = d?.result ?? null;
  const solved = Object.keys(done).length;

  const submit = (given: Given) =>
    start(async () => {
      setError('');
      const r = await submitAnswer(sid, p.id, given);
      if ('error' in r) return setError(r.error);
      setDone({ ...done, [p.id]: { given, result: r } });
      setShowAns(!r.correct);
    });

  const go = (k: number) => { setI(k); setShowAns(false); setError(''); window.scrollTo({ top: 0 }); };
  const filled = p.mode === 'input' ? answer.blanks.some((b) => b.trim()) : p.mode === 'match' ? answer.pairs.length > 0 : p.mode === 'choice' ? answer.choice.length > 0 : true;

  return (
    <div className="runner">
      <div className="run-top">
        <strong>{title}</strong>
        <span className="muted">{i + 1} / {problems.length}</span>
      </div>
      <div className="run-bar"><span style={{ width: `${(solved / problems.length) * 100}%` }} /></div>

      <ProblemView key={p.id} p={p} src={`/solve/img/${encodeURIComponent(p.id)}?k=q`} answer={answer}
        setAnswer={(a) => setAnswers({ ...answers, [p.id]: a })} result={result} locked={!!d || pending} />

      {d && (
        <div className={`verdict ${d.result.correct ? 'ok' : 'no'}`}>{d.result.correct ? '정답이에요!' : '아쉬워요, 틀렸어요'}</div>
      )}
      {(showAns || (p.mode === 'self' && !d && showAns)) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ans-img" src={`/solve/img/${encodeURIComponent(p.id)}?k=a`} alt="정답과 풀이" />
      )}
      {error && <p className="error">{error}</p>}

      <div className="run-actions">
        <button className="btn ghost" disabled={i === 0} onClick={() => go(i - 1)}>이전</button>
        {!d && p.mode !== 'self' && (
          <button className="btn" disabled={!filled || pending} onClick={() => submit(answer)}>{pending ? '채점 중…' : '채점하기'}</button>
        )}
        {!d && p.mode === 'self' && !showAns && (
          <button className="btn" onClick={() => setShowAns(true)}>공책에 풀고 정답 보기</button>
        )}
        {!d && p.mode === 'self' && showAns && (
          <>
            <button className="btn ok" disabled={pending} onClick={() => submit({ self: true })}>맞았어요</button>
            <button className="btn no" disabled={pending} onClick={() => submit({ self: false })}>틀렸어요</button>
          </>
        )}
        {d && !showAns && <button className="btn ghost" onClick={() => setShowAns(true)}>정답 보기</button>}
        {d && i < problems.length - 1 && <button className="btn" onClick={() => go(i + 1)}>다음</button>}
        {d && i === problems.length - 1 && solved === problems.length && (
          <button className="btn" disabled={pending} onClick={() => start(() => finishSession(sid))}>성적표 보기</button>
        )}
      </div>
      {i === problems.length - 1 && d && solved < problems.length && (
        <p className="muted">아직 안 푼 문제가 있어요: {problems.map((q, k) => (!done[q.id] ? k + 1 : null)).filter(Boolean).join(', ')}번</p>
      )}
      <div className="run-nums">
        {problems.map((q, k) => (
          <button key={q.id} className={`${k === i ? 'cur ' : ''}${done[q.id] ? (done[q.id].result.correct ? 'ok' : 'no') : ''}`} onClick={() => go(k)}>{k + 1}</button>
        ))}
      </div>
    </div>
  );
}
