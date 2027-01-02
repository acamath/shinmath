import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { todayKST } from '@/lib/bookings';
import { fromText, partText } from '@/lib/enroll';
import { loadSeats, type EnrollRow } from '@/lib/enroll-seats';
import { DAYS, SLOTS, courseName, groupOf, periodText, slotGroups } from '@/lib/schedule';
import Reveal from './reveal';

const digits = (s: string) => s.replace(/\D/g, '');
const keyOf = (phone: string, name: string) => `${digits(phone)}-${name}`;
const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name, 'ko');

/** 관리자 첫 화면: 학생, 시간표 두 항목. 이름을 누르면 개인 페이지로 */
export default async function AdminHome() {
  const { supabase } = (await requireAdmin())!;
  const [cards, seats] = await Promise.all([supabase.from('student_cards').select('phone, student_name, grade'), loadSeats(supabase)]);
  if (cards.error) throw cards.error;
  const students = new Map(cards.data.map((c) => [keyOf(c.phone, c.student_name), {
    name: c.student_name as string, grade: c.grade as string | null, href: `/admin/cards?${new URLSearchParams({ s: keyOf(c.phone, c.student_name) })}`,
  }]));
  // 방금 신청해서 아직 개인 페이지가 없는 학생은 신청 내용으로
  for (const r of [...seats.rows, ...seats.customs]) {
    const k = keyOf(r.parent_phone, r.student_name);
    if (!students.has(k)) students.set(k, { name: r.student_name, grade: r.grade, href: `/admin/inquiries/${r.id}` });
  }
  const list = [...students.values()].sort(byName);

  const today = todayKST();
  const entry = (r: EnrollRow, notes: (string | false | undefined)[]) => ({ ...students.get(keyOf(r.parent_phone, r.student_name))!, id: r.id, note: notes.filter(Boolean).join(' ') });
  /** 정한 달까지 다른 시간에 듣는 학생이 원래 반으로 돌아오는 달 */
  const back = (r: EnrollRow) => {
    const until = seats.customs.find((x) => keyOf(x.parent_phone, x.student_name) === keyOf(r.parent_phone, r.student_name) && x.answers.custom!.until)?.answers.custom!.until;
    return until && `${(Number(until.slice(5, 7)) % 12) + 1}월부터`;
  };
  const kidsAt = (s: (typeof SLOTS)[number], day: string) => {
    const g = slotGroups(s).find((k) => (groupOf(k).days as readonly string[]).includes(day));
    const c = g && courseName(s.label, g);
    const regular = c ? seats.lists.get(c)!.map((r, i) => entry(r, [i >= seats.cap(c) && '대기', back(r), r.answers.times?.[c] && partText(r.answers.times[c])])) : [];
    const custom = seats.customsOf(s.label).filter((r) => r.answers.custom!.days.includes(day))
      .map((r) => entry(r, [fromText(r.answers.custom!, today), r.answers.custom!.time && partText(r.answers.custom!.time)]));
    return [...regular, ...custom].sort(byName);
  };
  const grade = (g: string | null) => (g ? <><wbr />({g})</> : null);

  return (
    <Reveal className="home-pick" label="학생과 시간표" param="v" items={[
      {
        key: 'students', label: '학생',
        node: <ul className="name-list">{list.map((s) => <li key={s.href}><Link prefetch={false} href={s.href}>{s.name}{grade(s.grade)}</Link></li>)}</ul>,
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
                    <td key={d}>{kidsAt(s, d).map((k) => (
                      <Link key={k.id} prefetch={false} href={k.href}>{k.name}{grade(k.grade)}{k.note && <small>{k.note}</small>}</Link>
                    ))}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ),
      },
    ]} />
  );
}
