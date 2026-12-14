'use client';
import { useState, useTransition } from 'react';
import ProblemView, { type Answer } from '@/components/ProblemView';
import type { Given, PublicProblem } from '@/lib/grade';
import { finishSession, submitAnswer } from '../../actions';

type Done = Record<string, { given: Given; result: { correct: boolean; blanks?: boolean[] } }>;

const toAnswer = (p: PublicProblem, g?: Given): Answer => ({
  blanks: g?.blanks ?? p.blanks.map(() => ''), pairs: g?.pairs ?? [], choice: g?.choice ?? [],
});

/** MathLand식: 한 문제씩, 답을 고르거나 쓰고 '다음'. 채점 결과는 끝나고 성적표에서 */
export default function Runner({ sid, name, problems, done: initial }: { sid: string; name: string; problems: PublicProblem[]; done: Done }) {
  const first = problems.findIndex((p) => !initial[p.id]);
  const [i, setI] = useState(first === -1 ? problems.length - 1 : first);
  const [done, setDone] = useState<Done>(initial);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [peek, setPeek] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const p = problems[i];
  const answer = answers[p.id] ?? toAnswer(p, done[p.id]?.given);
  const last = i === problems.length - 1;

  const filled = p.mode === 'input' ? answer.blanks.some((b) => b.trim())
    : p.mode === 'match' ? answer.pairs.length > 0 : p.mode === 'choice' ? answer.choice.length > 0 : false;

  const go = (k: number) => { setPeek(false); setError(''); setI(k); window.scrollTo({ top: 0 }); };
  const advance = () => {
    if (last) return finishSession(sid);
    go(i + 1);
  };

  const submit = (given: Given) =>
    start(async () => {
      setError('');
      if (!done[p.id]) {
        const r = await submitAnswer(sid, p.id, given);
        if ('error' in r) return setError(r.error);
        setDone((d) => ({ ...d, [p.id]: { given, result: r } }));
      }
      await advance();
    });

  return (
    <div className="ml">
      <div className="ml-top">
        <strong>{name}</strong>
        <span className="ml-count"><small>문제</small> <b>{i + 1}</b> / {problems.length}</span>
      </div>
      <div className="ml-card">
        {p.label && <div className="ml-title">{p.label}</div>}
        <ProblemView key={p.id} p={p} src={`/solve/img/${encodeURIComponent(p.id)}?k=q`} answer={answer}
          setAnswer={(a) => setAnswers({ ...answers, [p.id]: a })} result={null} locked={pending || !!done[p.id]} />
        {p.mode === 'self' && (
          <div className="ml-self">
            {!peek ? (
              <button className="ml-btn" onClick={() => setPeek(true)}>공책에 풀었으면 정답 확인</button>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="ans-img" src={`/solve/img/${encodeURIComponent(p.id)}?k=a`} alt="정답과 풀이" />
                <div className="ml-row">
                  <span>내 답이 맞았나요?</span>
                  <button className="ml-btn ok" disabled={pending} onClick={() => submit({ self: true })}>맞았어요</button>
                  <button className="ml-btn no" disabled={pending} onClick={() => submit({ self: false })}>틀렸어요</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      {error && <p className="error">{error}</p>}
      <div className="ml-actions">
        <div className="ml-nav">
          <button className="ml-btn" disabled={pending || i === 0} onClick={() => go(i - 1)}>◀ 이전</button>
          <button className="ml-btn" disabled={pending || last} onClick={() => go(i + 1)}>건너뛰기 ▶</button>
        </div>
        <div className="ml-nav">
          <button className="ml-btn" disabled={pending} onClick={() => start(() => finishSession(sid))}>테스트 종료</button>
          {p.mode !== 'self' && (
            <button className="ml-btn dark" disabled={pending || (!filled && !done[p.id])} onClick={() => submit(answer)}>
              {pending ? '…' : last ? '끝내기' : '다음'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
