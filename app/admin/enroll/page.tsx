import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { courseLines, customDays } from '@/lib/enroll';
import { loadSeats } from '@/lib/enroll-seats';
import { CLASSES, groupOf, type GroupKey } from '@/lib/schedule';
import CustomForm from './custom-form';

/** 정규수업 신청을 반별 명단으로 (신청 순서, 정원이 넘으면 대기) */
export default async function EnrollAdmin() {
  const admin = (await requireAdmin())!;
  const { rows, customs, lists, cap: capOf, customsOf } = await loadSeats(admin.supabase);
  return (
    <>
      <h1 className="page">정규수업 신청 <span className="muted">({rows.length + customs.length}명)</span></h1>
      <div style={{ overflowX: 'auto' }}>
        <table className="free-slots enroll-list">
          <thead><tr><th>반</th><th>인원</th><th>학생 (2027 학년)</th></tr></thead>
          <tbody>
            {courseLines(CLASSES).map((c) => {
              const kids = lists.get(c.course)!;
              const cap = capOf(c.course);
              const groupDays = groupOf(c.course.split(' ')[1] as GroupKey).days as readonly string[];
              const extra = customsOf(c.label).filter((r) => r.answers.custom!.days.some((d) => groupDays.includes(d)));
              return (
                <tr key={c.course}>
                  <td className="t">{c.period}<small className="muted">{c.days}<br />{c.time}</small></td>
                  <td className="n">{Math.min(kids.length, cap)} / {cap}{extra.length > 0 && <><br />상담 {extra.length}</>}{kids.length > cap && <><br />대기 {kids.length - cap}</>}</td>
                  <td>
                    {kids.map((r, i) => (
                      <span key={r.id}>
                        {i >= cap && <small className="wait">대기 {i - cap + 1}</small>}
                        <Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link> <small className="muted">{r.grade}</small>{' '}
                        <a className="muted" href={`tel:${r.parent_phone}`}>{r.parent_phone}</a>
                        {r.answers.change_unseen ? <small className="badge new"> 변경</small> : null}{r.answers.message ? ' 📝' : ''}
                      </span>
                    ))}
                    {extra.map((r) => (
                      <span key={r.id}>
                        <small className="badge">상담 {customDays(r.answers.custom!.days)}</small>{' '}
                        <Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link> <small className="muted">{r.grade}</small>{' '}
                        <a className="muted" href={`tel:${r.parent_phone}`}>{r.parent_phone}</a>
                      </span>
                    ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <CustomForm />
    </>
  );
}
