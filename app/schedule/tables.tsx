'use client';
import { DAYS, FEES, SLOTS } from '@/lib/schedule';

const won = (n: number) => n.toLocaleString('ko-KR');
const gradeClass = (c: string) => `g ${c.startsWith('중') ? 'mid' : `g${c.replace(/\D/g, '')}`}`;

/** 시간표 + 수강료 + 안내. onPick 을 주면 반을 눌러 고를 수 있고, 고른 반만 또렷하게 보임 */
export default function ScheduleTables({
  picked = [],
  onPick,
  headings = true,
}: {
  picked?: string[];
  onPick?: (c: string) => void;
  headings?: boolean;
}) {
  const dim = (on: boolean) => (picked.length && !on ? ' dim' : '');
  const has = (cs: string[]) => cs.some((c) => picked.includes(c));
  const feeOf = (c: string) => FEES.find((f) => f.grades.split(' · ').includes(c))?.fee ?? 0;
  return (
    <div className={`sched-tables${onPick ? ' pickable' : ''}${headings ? '' : ' compact'}`}>
      {headings && <h1 className="page">시간표</h1>}
      <table className="tt">
        <thead>
          <tr>
            <th />
            {DAYS.map((d) => (
              <th key={d}>{d}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SLOTS.map((s) => (
            <tr key={s.time}>
              <th className={`time${dim(has(s.classes))}`}>
                {s.time.split(' ~ ').map((t, i) => (
                  <span key={i}>{i ? `~ ${t}` : t}</span>
                ))}
              </th>
              {s.classes.map((c, i) => (
                <td key={i}>
                  {c &&
                    (onPick ? (
                      <button type="button" className={`${gradeClass(c)}${dim(picked.includes(c))}${picked.includes(c) ? ' on' : ''}`}
                        aria-pressed={picked.includes(c)} onClick={() => onPick(c)}>
                        {c}
                      </button>
                    ) : (
                      <span className={gradeClass(c)}>{c}</span>
                    ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {headings && <h1 className="page fee-title">수강료</h1>}
      <table className="fee">
        <thead>
          <tr>
            <th>학년</th>
            <th>요일</th>
            <th>월 수강료</th>
          </tr>
        </thead>
        <tbody>
          {FEES.map((f) => (
            <tr key={f.grades} className={dim(has(f.grades.split(' · '))).trim()}>
              <td>{f.grades}</td>
              <td>
                {f.days}
                <small>
                  주 {f.perWeek}회 · {f.minutes}분
                </small>
              </td>
              <td className="won">{won(f.fee)}원</td>
            </tr>
          ))}
        </tbody>
      </table>
      {picked.length > 1 && (
        <p className="sum">
          {picked.join(' + ')} 월 수강료<b>{won(picked.reduce((t, c) => t + feeOf(c), 0))}원</b>
        </p>
      )}
      <ul className="free-day">
        <li className="first">수강료는 매월 1일 ~ 28일까지의 수업료입니다.</li>
        <li>29 · 30 · 31일은 학원 재량에 따라 휴강, 특강, 보강, 테스트 등으로 운영합니다.</li>
      </ul>
    </div>
  );
}
