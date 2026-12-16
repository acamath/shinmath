import type { Metadata } from 'next';
import Header from '../header';
import { CAPACITY, DAYS, FEES, SLOTS, monthlyFee } from '@/lib/schedule';

export const metadata: Metadata = { title: '시간표 · 수강료' };

const won = (n: number) => n.toLocaleString('ko-KR');
const gradeClass = (c: string) => `g ${c.startsWith('중') ? 'mid' : `g${c.replace(/\D/g, '')}`}`;

export default function SchedulePage() {
  return (
    <main className="wrap sched">
      <Header />

      <h1 className="page">시간표</h1>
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
              <th className="time">{s.time.split(' ~ ').map((t, i) => <span key={i}>{i ? `~ ${t}` : t}</span>)}</th>
              {s.classes.map((c, i) => (
                <td key={i}>
                  {c && <span className={gradeClass(c)}>{c}</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <h1 className="page fee-title">수강료</h1>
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
            <tr key={f.grades}>
              <td>{f.grades}</td>
              <td>
                {f.days}
                <small>
                  주 {f.perWeek}회 · {f.minutes}분
                </small>
              </td>
              <td className="won">{won(monthlyFee(f))}원</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sched-note">
        매월 1일 ~ 28일 수업 · 반 정원 {CAPACITY}명
      </p>
      <p className="free-day">
        <b>29 · 30 · 31일은 Free Day</b>
        휴강 · 특강 · 보강 · 테스트
      </p>
    </main>
  );
}
