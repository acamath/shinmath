'use client';
import { DAYS, FEES, GROUPS, SLOTS, courseName, feeOfCourse, groupOf, type GroupKey } from '@/lib/schedule';

const won = (n: number) => n.toLocaleString('ko-KR');
const groupOfDay = (d: string) => GROUPS.find((g) => (g.days as readonly string[]).includes(d))!.key;
const tone = (label: string, g: GroupKey) => `g ${label.startsWith('중') ? 'mid' : g === '월수금' ? 'g1' : 'g2'}`;

/** 시간표 + 수강료 + 안내. onPick 을 주면 반(시간대 × 요일 묶음)을 눌러 고를 수 있고, 고른 반만 또렷하게 보임 */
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
  const pickedGroup = (g: GroupKey, level: string) =>
    picked.some((c) => c.endsWith(` ${g}`) && (c.startsWith('중') ? '중등' : '초등') === level);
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
              <th className={`time${dim(picked.some((c) => c.startsWith(`${s.label} `)))}`}>
                {s.time.split(' ~ ').map((t, i) => (
                  <span key={i}>{i ? `~ ${t}` : t}</span>
                ))}
              </th>
              {DAYS.map((d) => {
                const g = groupOfDay(d);
                if (!s.groups.includes(g)) return <td key={d} />;
                const c = courseName(s.label, g);
                const on = picked.includes(c);
                return (
                  <td key={d}>
                    {onPick ? (
                      <button type="button" className={`${tone(s.label, g)}${dim(on)}${on ? ' on' : ''}`} aria-pressed={on}
                        aria-label={`${s.label} ${groupOf(g).label}`} onClick={() => onPick(c)}>
                        {s.label}
                      </button>
                    ) : (
                      <span className={tone(s.label, g)}>{s.label}</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="tt-note">학년은 권장이며, 진도에 따라 옆 시간대로 옮길 수 있습니다.</p>

      {headings && <h1 className="page fee-title">수강료</h1>}
      <table className="fee">
        <thead>
          <tr>
            <th>과정</th>
            <th>요일</th>
            <th>월 수강료</th>
          </tr>
        </thead>
        <tbody>
          {FEES.map((f) => (
            <tr key={f.level + f.group} className={dim(pickedGroup(f.group, f.level)).trim()}>
              <td>{f.level}</td>
              <td>
                {groupOf(f.group).label}
                <small>
                  주 {groupOf(f.group).perWeek}회 · {f.minutes}분
                </small>
              </td>
              <td className="won">{won(f.fee)}원</td>
            </tr>
          ))}
        </tbody>
      </table>
      {picked.length > 1 && (
        <p className="sum">
          {picked.map((c) => `${c.split(' ')[0]} ${groupOf(c.split(' ')[1] as GroupKey).label.replaceAll(' · ', '')}`).join(' + ')} 합계
          <b>{won(picked.reduce((t, c) => t + feeOfCourse(c), 0))}원</b>
        </p>
      )}
      <ul className="free-day">
        <li className="first">수강료는 매월 1일 ~ 28일까지의 수업료입니다.</li>
        <li>29 · 30 · 31일은 학원 재량에 따라 휴강, 특강, 보강, 테스트 등으로 운영합니다.</li>
      </ul>
    </div>
  );
}
