import type { Metadata } from 'next';
import Header from '../header';
import { CAPACITY, DAYS, FEES, MINUTES, SLOTS, WEEKS, monthlyFee } from '@/lib/schedule';

export const metadata: Metadata = { title: '시간표 · 수강료' };

const won = (n: number) => n.toLocaleString('ko-KR');
const gradeClass = (c: string) => (c ? `g g${c.replace(/\D/g, '')}` : 'g');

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
                <small>주 {f.perWeek}회</small>
              </td>
              <td className="won">{won(monthlyFee(f.perWeek))}원</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sched-note">
        1회 {MINUTES}분 · {WEEKS}주 기준 · 반 정원 {CAPACITY}명
      </p>
    </main>
  );
}
