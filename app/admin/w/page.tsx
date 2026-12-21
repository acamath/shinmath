import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

/** 학생별 수업자료(문제지) 목록과 점수 */
export default async function Worksheets() {
  const admin = (await requireAdmin())!;
  const { data: rows, error } = await admin.supabase.from('worksheets')
    .select('code, student_name, grade, title, total, score, scored_at, scanned_at').order('code', { ascending: false });
  return (
    <>
      <h1 className="page">수업자료 <span className="muted">({rows?.length ?? 0}장)</span></h1>
      {error && <p className="error">불러오기 실패: {error.message}</p>}
      <table className="table">
        <thead><tr><th>번호</th><th>날짜</th><th>학생</th><th>구성</th><th>점수</th></tr></thead>
        <tbody>
          {(rows ?? []).map((r) => (
            <tr key={r.code}>
              <td><Link href={`/admin/w/${r.code}`}>{r.code}</Link></td>
              <td className="muted">{r.scanned_at ? new Date(r.scanned_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }) : '-'}</td>
              <td>{r.student_name} <span className="muted">{r.grade}</span></td>
              <td className="muted">{r.title}</td>
              <td>{r.score == null ? <span className="muted">채점 전</span> : <b>{r.score} / {r.total}</b>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
