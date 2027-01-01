import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { todayKST } from '@/lib/bookings';
import { fmtKST } from '@/lib/free';
import { customDays, fromText, partText, untilOptions, untilText } from '@/lib/enroll';
import { loadSeats } from '@/lib/enroll-seats';
import { GROUPS, SLOTS, courseName, slotGroups } from '@/lib/schedule';
import CustomForm from './custom-form';

type Row = Awaited<ReturnType<typeof loadSeats>>['rows'][number];
const Kid = ({ r, tag }: { r: Row; tag: React.ReactNode }) => (
  <li>
    <span><Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link> <small className="muted">{r.grade}</small> {tag}{r.answers.change_unseen ? <small className="badge new">변경</small> : null}{r.answers.message ? <small className="muted nw"> 📝 {fmtKST(r.answers.message_at ?? r.created_at)}</small> : null}</span>
    <a className="muted" href={`tel:${r.parent_phone}`}>{r.parent_phone}</a>
  </li>
);

/** 정규수업 신청을 반별 명단으로 (신청 순서, 정원이 넘으면 대기) */
export default async function EnrollAdmin() {
  const admin = (await requireAdmin())!;
  const { rows, customs, lists, cap: capOf, customsOf } = await loadSeats(admin.supabase);
  /** 정한 달까지만 다른 시간에 듣는 학생이면, 원래 신청한 반으로 돌아오는 달 */
  const backMonth = (r: Row) => {
    const c = customs.find((x) => x.student_name === r.student_name && x.parent_phone === r.parent_phone && x.answers.custom!.until);
    return c && (Number(c.answers.custom!.until!.slice(5, 7)) % 12) + 1;
  };
  return (
    <>
      <h1 className="page">정규수업 신청 <span className="muted">({new Set([...rows, ...customs].map((r) => r.student_name + r.parent_phone)).size}명)</span></h1>
      <table className="seat-grid">
        <thead><tr><th /><th>월 · 수 · 금</th><th>화 · 목</th></tr></thead>
        <tbody>
          {SLOTS.map((s) => (
            <tr key={s.label}>
              <th>{s.name}<small>{s.time}</small></th>
              {GROUPS.map(({ key: g, days, label }) => {
                if (!slotGroups(s).includes(g)) return <td key={g} className="none" />;
                const kids = lists.get(courseName(s.label, g))!;
                const cap = capOf(courseName(s.label, g));
                const extra = customsOf(s.label).filter((r) => r.answers.custom!.days.some((d) => (days as readonly string[]).includes(d)));
                return (
                  <td key={g} data-days={label}>
                    <p className={kids.length >= cap ? 'cnt full' : 'cnt'}>
                      <b>{Math.min(kids.length, cap)}</b> / {cap}명{extra.length > 0 && ` · 상담 ${extra.length}`}{kids.length > cap && ` · 대기 ${kids.length - cap}`}
                    </p>
                    <ul>
                      {kids.map((r, i) => (
                        <Kid key={r.id} r={r} tag={<>
                          {i >= cap && <small className="wait">대기 {i - cap + 1}</small>}
                          {r.answers.times?.[courseName(s.label, g)] && <small className="badge">{partText(r.answers.times[courseName(s.label, g)])}</small>}
                          {backMonth(r) && <small className="badge">{backMonth(r)}월부터</small>}
                        </>} />
                      ))}
                      {extra.map((r) => (
                        <Kid key={r.id} r={r} tag={<>
                          <small className="badge">{r.answers.custom!.days.length === 5 ? '매일' : `${customDays(r.answers.custom!.days.filter((d) => (days as readonly string[]).includes(d)))}만`}</small>
                          {fromText(r.answers.custom!, todayKST()) && <small className="badge">{fromText(r.answers.custom!, todayKST())}</small>}
                          {r.answers.custom!.time && <small className="badge">{partText(r.answers.custom!.time)}</small>}
                          {r.answers.custom!.until && <small className="badge">{untilText(r.answers.custom!.until)}</small>}
                        </>} />
                      ))}
                    </ul>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <CustomForm untils={untilOptions(todayKST())} />
    </>
  );
}
