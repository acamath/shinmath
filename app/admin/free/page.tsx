import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { FREE_DAYS, FREE_TIMES, hm } from '@/lib/free';

/** 무료수업 신청을 날짜×시간 표로 (같은 칸에 여러 명 가능) */
export default async function FreeAdmin() {
  const admin = (await requireAdmin())!;
  const { data: rows, error } = await admin.supabase.from('inquiries').select('id, student_name, grade, answers')
    .eq('answers->>kind', '12월 무료수업').is('deleted_at', null).order('created_at');
  const at = (slot: string) => (rows ?? []).filter((r) => ((r.answers?.free ?? []) as string[]).includes(slot));
  return (
    <>
      <h1 className="page">12월 무료수업 <span className="muted">({rows?.length ?? 0}명)</span></h1>
      {error && <p className="error">불러오기 실패: {error.message}</p>}
      <div style={{ overflowX: 'auto' }}>
        <table className="free-slots">
          <thead>
            <tr><th />{FREE_DAYS.map((d) => <th key={d.key}>{d.label}({d.dow})</th>)}</tr>
          </thead>
          <tbody>
            {FREE_TIMES.map((t) => (
              <tr key={t}>
                <td className="t">{hm(t)}</td>
                {FREE_DAYS.map((d) => (
                  <td key={d.key}>
                    {at(`${d.key} ${t}`).map((r) => (
                      <span key={r.id}><Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link> <small className="muted">{r.grade}</small>{r.answers?.parent_memo ? ' 📝' : ''}</span>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(rows ?? []).some((r) => r.answers?.parent_memo) && (
        <>
          <h2 style={{ marginTop: 28 }}>학부모 메모</h2>
          <dl className="dl">
            {(rows ?? []).filter((r) => r.answers?.parent_memo).map((r) => (
              <div key={r.id} style={{ display: 'contents' }}>
                <dt><Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link></dt>
                <dd style={{ whiteSpace: 'pre-wrap' }}>{r.answers.parent_memo}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </>
  );
}
