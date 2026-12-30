'use client';
import { DAYS, GROUPS, SLOTS, courseName, courseText, feeOfCourse, groupOf, slotGroups, type GroupKey } from '@/lib/schedule';

const won = (n: number) => n.toLocaleString('ko-KR');
const groupOfDay = (d: string) => GROUPS.find((g) => (g.days as readonly string[]).includes(d))!.key;
/** 휴대폰의 좁은 칸에서는 '중등 / 과정반' 두 줄로 */
const cellName = (n: string) => (n.endsWith('과정반') ? <>{n.slice(0, -3)}<wbr />과정반</> : n);
const tone = (label: string, g: GroupKey) => `g ${label.startsWith('중') ? 'mid' : g === '월수금' ? 'g1' : 'g2'}`;

/** 시간표 + 수강료 + 안내. onPick 을 주면 반(시간대 × 요일 묶음)을 눌러 고를 수 있고, 고른 반만 또렷하게 보임 */
export default function ScheduleTables({
  picked = [],
  onPick,
  headings = true,
  showSum = true,
  full = [],
}: {
  picked?: string[];
  onPick?: (c: string) => void;
  headings?: boolean;
  showSum?: boolean;
  /** 정원이 차서 '마감'으로 보일 반 */
  full?: string[];
}) {
  const dim = (on: boolean) => (picked.length && !on ? ' dim' : '');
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
                {s.who && <small>{s.who}</small>}
              </th>
              {DAYS.map((d) => {
                const g = groupOfDay(d);
                if (!slotGroups(s).includes(g)) return <td key={d} />;
                const c = courseName(s.label, g);
                const on = picked.includes(c);
                return (
                  <td key={d}>
                    {onPick ? (
                      <button type="button" className={`${tone(s.label, g)}${dim(on)}${on ? ' on' : ''}`} aria-pressed={on}
                        aria-label={`${courseText(c)}${full.includes(c) ? ' 마감' : ''}`} onClick={() => onPick(c)}>
                        {cellName(s.name)}{full.includes(c) && <small>마감</small>}
                      </button>
                    ) : (
                      <span className={tone(s.label, g)}>{cellName(s.name)}</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {headings && <h1 className="page fee-title">수강료</h1>}
      <table className="fee">
        <thead>
          <tr>
            <th>반</th>
            {GROUPS.map((g) => (
              <th key={g.key}>{g.label}<small>주 {g.perWeek}회</small></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SLOTS.map((s) => (
            <tr key={s.label} className={dim(picked.some((c) => c.startsWith(`${s.label} `))).trim()}>
              <td>
                {s.name}
                <small>{s.minutes}분</small>
              </td>
              {GROUPS.map((g) => {
                const f = s.fee[g.key];
                const off = picked.length > 0 && !picked.includes(courseName(s.label, g.key));
                return <td key={g.key} className={f ? `won${off ? ' dim' : ''}` : 'none'}>{f ? `${won(f)}원` : '–'}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {showSum && picked.length > 1 && (
        <p className="sum">
          {picked.map(courseText).join(' + ')} 합계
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
