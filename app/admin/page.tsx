import type { ReactNode } from 'react';
import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { timeLabel, todayKST, type Booking } from '@/lib/bookings';
import { addDays, classesOn, dueDay, dueText, isFreeDay, kidsAt, personKey, weekday } from '@/lib/day-plan';
import { partText } from '@/lib/enroll';
import { loadSeats, type EnrollRow } from '@/lib/enroll-seats';
import { shortDay } from '@/lib/lessons';
import { DAYS, SLOTS, periodText } from '@/lib/schedule';
import { cardLines, hasBook, type StudentCard } from '@/lib/student-page';
import { signOut } from '../login/actions';
import Reveal from './reveal';

const WEEKS = 4;
/** 첫 화면 맨 아래에 접어 둔 나머지 화면. 숙제 지정(/admin/assign), 문항(/admin/problems), 문제 DB(/admin/db)는 원장님이 나중에 고쳐서 넣기로 해 뺌. 화면과 자료는 그대로 있음 */
const MORE = [
  ['/admin/inquiries', '상담 신청'], ['/admin/calendar', '상담 예약'], ['/admin/enroll', '정규수업'], ['/admin/free', '무료수업'], ['/admin/schedule', '수강료'],
  ['/admin/books', '문제집 수준표'], ['/admin/students', '문제풀이 학생'], ['/admin/stats', '통계'], ['/admin/qr', 'QR'],
] as const;

/** 관리자 첫 화면: 스케줄, 학생, 시간표. 이름을 누르면 개인 페이지로 */
export default async function AdminHome() {
  const { supabase } = (await requireAdmin())!;
  const today = todayKST();
  const first = addDays(today, -new Date(`${today}T00:00:00Z`).getUTCDay()); // 이번 주 일요일
  const dates = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(first, i));
  const [cards, seats, bookings] = await Promise.all([
    supabase.from('student_cards').select('phone, student_name, grade, auto_todo, own_todo, auto_study, own_study'), loadSeats(supabase),
    supabase.from('bookings').select('id, day, start_time, student_name, info').gte('day', today).lte('day', dates.at(-1)!).order('start_time'),
  ]);
  if (cards.error) throw cards.error;
  if (bookings.error) throw bookings.error;

  // 들을 시간이 있는 학생: 상담으로 정한 시간이 있거나, 신청한 반에서 대기가 아닌 반이 하나라도 있음
  const timed = new Set([...seats.customs, ...seats.rows.filter((r) => (r.answers.course ?? []).length > seats.waitingOf(r.id).length)].map(personKey));
  const students = new Map(cards.data.map((c) => {
    const key = `${c.phone}-${c.student_name}`;
    return [key, { name: c.student_name as string, grade: c.grade as string | null, href: `/admin/cards?${new URLSearchParams({ s: key })}`, open: [!hasBook(c as unknown as StudentCard) && '교재', !timed.has(key) && '시간'].filter(Boolean) }];
  }));
  // 방금 신청해서 아직 개인 페이지가 없는 학생은 신청 내용으로
  for (const r of [...seats.rows, ...seats.customs]) {
    if (!students.has(personKey(r))) students.set(personKey(r), { name: r.student_name, grade: r.grade, href: `/admin/inquiries/${r.id}`, open: ['교재', !timed.has(personKey(r)) && '시간'].filter(Boolean) });
  }
  const list = [...students.values()].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  // 교재나 시간이 안 정해진 학생은 주황색 테두리. 둘 다 정해지면 저절로 없어짐
  const person = (s: (typeof list)[number], note?: ReactNode) => (
    <Link prefetch={false} href={s.href} className={s.open.length ? 'unset' : undefined} title={s.open.length ? `아직 안 정해짐: ${s.open.join(', ')}` : undefined}>{s.name}{s.grade && ` (${s.grade})`}{note && <small>{note}</small>}</Link>
  );
  const kid = (r: EnrollRow, note?: ReactNode) => person(students.get(personKey(r))!, note);

  const todos = cards.data.flatMap((c) => cardLines(c as unknown as StudentCard, 'todo').map((line) => ({ who: students.get(`${c.phone}-${c.student_name}`)!, line, due: dueDay(line, today) })));
  const todoList = (items: typeof todos, full: boolean) => (
    <ul className="todo-list">{items.map((t, i) => <li key={i}>{person(t.who)} {full ? t.line : dueText(t.line)}</li>)}</ul>
  );

  const plan = (day: string) => {
    const classes = classesOn(seats, day);
    const meets = (bookings.data as Booking[]).filter((b) => b.day === day);
    const due = todos.filter((t) => t.due === day);
    const late = day === today ? todos.filter((t) => t.due && t.due < today) : [];
    const undated = day === today ? todos.filter((t) => !t.due) : [];
    return (
      <div className="plan">
        <h2>{shortDay(day)}{day === today && ' 오늘'}</h2>
        <section>
          <h3>오는 학생</h3>
          {classes.length ? (
            <dl>{classes.map(({ slot, kids }) => (
              <div key={slot.label}><dt><b>{periodText(slot.label)}</b> {slot.time.replace(' ~ ', '~')}</dt><dd>{kids.map((k) => <span key={k.row.id}>{kid(k.row, k.time && partText(k.time))}</span>)}</dd></div>
            ))}</dl>
          ) : <p className="muted">{isFreeDay(day) ? 'Free Day (수업 없음)' : '수업 없음'}</p>}
        </section>
        <section>
          <h3>할 일</h3>
          {meets.length > 0 && <ul className="todo-list">{meets.map((b) => <li key={b.id}><Link href={`/admin/calendar?d=${b.day}`}>{b.student_name}</Link> {timeLabel(b.start_time)} 상담{b.info ? ` (${b.info})` : ''}</li>)}</ul>}
          {due.length > 0 && todoList(due, false)}
          {!meets.length && !due.length && <p className="muted">없음</p>}
          {late.length > 0 && <><h4>날짜가 지난 일</h4>{todoList(late, true)}</>}
          {undated.length > 0 && <><h4>날짜를 정하지 않은 일</h4>{todoList(undated, true)}</>}
        </section>
      </div>
    );
  };
  const count = (day: string) => classesOn(seats, day).reduce((n, c) => n + c.kids.length, 0);

  return (
    <>
      <Reveal className="home-pick" label="스케줄, 학생, 시간표" param="v" items={[
        {
          key: 'schedule', label: '스케줄',
          node: <Reveal className="month" label="날짜" initial={today} items={dates.map((d) => ({
            key: d, disabled: d < today, node: d < today ? null : plan(d),
            label: <><small>{weekday(d)}</small><b>{d.slice(8) === '01' || d === first ? `${Number(d.slice(5, 7))}/` : ''}{Number(d.slice(8))}</b>{d >= today && count(d) > 0 && <small>{count(d)}명</small>}{d >= today && (todos.some((t) => t.due === d) || bookings.data.some((b) => b.day === d)) && <small>할 일</small>}</>,
          }))} />,
        },
        {
          key: 'students', label: '학생',
          node: <ul className="name-list">{list.map((s) => <li key={s.href}>{person(s)}</li>)}</ul>,
        },
        {
          key: 'timetable', label: '시간표',
          node: (
            <table className="week">
              <thead><tr><th aria-label="교시" />{DAYS.map((d) => <th key={d} scope="col">{d}</th>)}</tr></thead>
              <tbody>
                {SLOTS.map((s) => (
                  <tr key={s.label}>
                    <th scope="row"><b>{periodText(s.label)}</b><span>{s.time.replace(' ~ ', '~')}</span><span>({s.minutes}분수업)</span></th>
                    {DAYS.map((d) => (
                      <td key={d}>{kidsAt(seats, s, d, today).map((k) => <span key={k.row.id}>{kid(k.row, [k.wait && '대기', k.time && partText(k.time)].filter(Boolean).join(' '))}</span>)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ),
        },
      ]} />
      <details className="more">
        <summary>다른 화면</summary>
        <p>{MORE.map(([href, label]) => <Link key={href} prefetch={false} href={href}>{label}</Link>)}</p>
        <form action={signOut}><button className="btn ghost small">로그아웃</button></form>
      </details>
    </>
  );
}
