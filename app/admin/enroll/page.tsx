import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { customDays } from '@/lib/enroll';
import { loadSeats } from '@/lib/enroll-seats';
import { GROUPS, SLOTS, courseName, slotGroups } from '@/lib/schedule';
import CustomForm from './custom-form';

type Row = Awaited<ReturnType<typeof loadSeats>>['rows'][number];
const Kid = ({ r, tag }: { r: Row; tag: React.ReactNode }) => (
  <li>
    <span><Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link> <small className="muted">{r.grade}</small> {tag}{r.answers.change_unseen ? <small className="badge new">변경</small> : null}{r.answers.message ? ' 📝' : ''}</span>
    <a className="muted" href={`tel:${r.parent_phone}`}>{r.parent_phone}</a>
  </li>
);

/** 정규수업 신청을 반별 명단으로 (신청 순서, 정원이 넘으면 대기) */
export default async function EnrollAdmin() {
  const admin = (await requireAdmin())!;
  const { rows, customs, lists, cap: capOf, customsOf } = await loadSeats(admin.supabase);
  return (
    <>
      <h1 className="page">정규수업 신청 <span className="muted">({rows.length + customs.length}명)</span></h1>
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
                        <Kid key={r.id} r={r} tag={i >= cap ? <small className="wait">대기 {i - cap + 1}</small> : null} />
                      ))}
                      {extra.map((r) => (
                        <Kid key={r.id} r={r} tag={<small className="badge">상담 {customDays(r.answers.custom!.days)}</small>} />
                      ))}
                    </ul>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <CustomForm />
    </>
  );
}
