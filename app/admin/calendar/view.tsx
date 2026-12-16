import Link from 'next/link';
import { Booking, LENGTHS, SLOT_END, SLOT_START, WEEK, dayLabel, timeLabel, toHHMM, toMin } from '@/lib/bookings';
import { addBooking, deleteBooking } from './actions';
import ConfirmButton from './confirm-button';

export default function CalendarView({ month, day, pickTime, list, today, error }:
  { month: string; day: string | null; pickTime: string | null; list: Booking[]; today: string; error?: string }) {
  const [y, mo] = month.split('-').map(Number);
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const daysIn = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const byDay = new Map<string, Booking[]>();
  for (const b of list) byDay.set(b.day, [...(byDay.get(b.day) ?? []), b]);
  const prev = new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 7);

  const cells: (string | null)[] = Array(first.getUTCDay()).fill(null);
  for (let i = 1; i <= daysIn; i++) cells.push(`${month}-${String(i).padStart(2, '0')}`);
  while (cells.length % 7) cells.push(null);

  const dayList = day ? (byDay.get(day) ?? []) : [];
  const covered = new Map<number, Booking>();
  for (const b of dayList) for (let t = toMin(b.start_time); t < toMin(b.start_time) + b.minutes; t += 30) covered.set(t, b);

  return (
    <>
      <h1 className="page">상담 예약</h1>
      {error && <p className="error">불러오기 실패: {error}</p>}
      <div className="cal-wrap">
        <section className="cal">
          <div className="cal-head">
            <Link href={`/admin/calendar?m=${prev}`} aria-label="이전 달">‹</Link>
            <b>{y}년 {mo}월</b>
            <Link href={`/admin/calendar?m=${next}`} aria-label="다음 달">›</Link>
          </div>
          <div className="cal-grid">
            {WEEK.map((w, i) => <div key={w} className={`cal-w${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}`}>{w}</div>)}
            {cells.map((c, i) => c ? (
              <Link key={c} href={`/admin/calendar?d=${c}`}
                className={`cal-d${c === today ? ' today' : ''}${c === day ? ' on' : ''}${i % 7 === 0 ? ' sun' : i % 7 === 6 ? ' sat' : ''}`}>
                <span className="n">{Number(c.slice(8))}</span>
                {(byDay.get(c) ?? []).map((b) => (
                  <span key={b.id} className="cal-b">{timeLabel(b.start_time).replace('오후 ', '').replace('오전 ', '')} {b.student_name}</span>
                ))}
              </Link>
            ) : <div key={`e${i}`} className="cal-d empty" />)}
          </div>
        </section>

        {day && (
          <section className="slots">
            <h2>{dayLabel(day)}</h2>
            {pickTime && !covered.has(toMin(pickTime)) && (
              <form action={addBooking} className="slot-form">
                <input type="hidden" name="day" value={day} />
                <input type="hidden" name="time" value={pickTime} />
                <p className="slot-when">{timeLabel(pickTime)} 상담 예약</p>
                <label>학생 이름<input name="student_name" required autoFocus /></label>
                <label>학교·학년<input name="info" /></label>
                <label>상담 시간
                  <select name="minutes" defaultValue={30}>
                    {LENGTHS.filter((l) => toMin(pickTime) + l <= SLOT_END && ![...Array(l / 30).keys()].some((k) => covered.has(toMin(pickTime) + k * 30)))
                      .map((l) => <option key={l} value={l}>{l === 30 ? '30분' : `${l / 60}시간${l % 60 ? ' 30분' : ''}`}</option>)}
                  </select>
                </label>
                <label>메모<textarea name="memo" rows={2} /></label>
                <div className="slot-actions">
                  <button className="btn small">예약</button>
                  <Link className="btn ghost small" href={`/admin/calendar?d=${day}`}>취소</Link>
                </div>
              </form>
            )}
            <ul className="slot-list">
              {Array.from({ length: (SLOT_END - SLOT_START) / 30 }, (_, k) => SLOT_START + k * 30).map((t) => {
                const b = covered.get(t);
                if (b && toMin(b.start_time) !== t) return null;
                return (
                  <li key={t} className={b ? 'booked' : ''} style={b ? { minHeight: 40 * (b.minutes / 30) } : undefined}>
                    <span className="t">{timeLabel(t)}</span>
                    {b ? (
                      <div className="who">
                        <b>{b.student_name}</b>{b.info ? <span> · {b.info}</span> : null}
                        <span className="len"> ({timeLabel(t)} ~ {timeLabel(t + b.minutes)})</span>
                        {b.memo && <p>{b.memo}</p>}
                        <form action={deleteBooking}>
                          <input type="hidden" name="id" value={b.id} /><input type="hidden" name="day" value={day} />
                          <ConfirmButton message={`${b.student_name} 상담 예약을 지울까요?`} />
                        </form>
                      </div>
                    ) : (
                      <Link className="free" href={`/admin/calendar?d=${day}&t=${toHHMM(t)}`}>+</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
