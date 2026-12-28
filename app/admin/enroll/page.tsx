import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { CLASS_SIZE, courseLines } from '@/lib/enroll';
import { loadSeats } from '@/lib/enroll-seats';
import { CLASSES } from '@/lib/schedule';

/** 정규수업 신청을 반별 명단으로 (신청 순서, 정원이 넘으면 대기) */
export default async function EnrollAdmin() {
  const admin = (await requireAdmin())!;
  const { rows, lists } = await loadSeats(admin.supabase);
  return (
    <>
      <h1 className="page">정규수업 신청 <span className="muted">({rows.length}명)</span></h1>
      <div style={{ overflowX: 'auto' }}>
        <table className="free-slots enroll-list">
          <thead><tr><th>반</th><th>인원</th><th>학생 (2027 학년)</th></tr></thead>
          <tbody>
            {courseLines(CLASSES).map((c) => {
              const kids = lists.get(c.course)!;
              return (
                <tr key={c.course}>
                  <td className="t">{c.label}<small className="muted">{c.days}<br />{c.time}</small></td>
                  <td className="n">{Math.min(kids.length, CLASS_SIZE)} / {CLASS_SIZE}{kids.length > CLASS_SIZE && <><br />대기 {kids.length - CLASS_SIZE}</>}</td>
                  <td>
                    {kids.map((r, i) => (
                      <span key={r.id}>
                        {i >= CLASS_SIZE && <small className="wait">대기 {i - CLASS_SIZE + 1}</small>}
                        <Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link> <small className="muted">{r.grade}</small>{' '}
                        <a className="muted" href={`tel:${r.parent_phone}`}>{r.parent_phone}</a>
                        {r.answers.change_unseen ? <small className="badge new"> 변경</small> : null}{r.answers.message ? ' 📝' : ''}
                      </span>
                    ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
