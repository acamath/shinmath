import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';

const fmt = (d: string) =>
  new Date(d).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function ScansHome() {
  const admin = (await requireAdmin())!;
  const { data: rows, error } = await admin.supabase
    .from('scans').select('student_code, student_name, school, grade, created_at')
    .order('created_at', { ascending: false }).limit(5000);

  const students = new Map<string, { code: string; name: string; school: string; grade: string; n: number; last: string }>();
  for (const r of rows ?? []) {
    const s = students.get(r.student_code);
    if (s) s.n++;
    else students.set(r.student_code, { code: r.student_code, name: r.student_name, school: r.school ?? '', grade: r.grade ?? '', n: 1, last: r.created_at });
  }
  const list = [...students.values()].sort((a, b) => a.name.localeCompare(b.name, 'ko'));

  return (
    <>
      <h1 className="page">학생별 사진</h1>
      {error && <p className="error">불러오기 실패: {error.message}</p>}
      {rows && list.length === 0 && <p className="muted">아직 찍은 사진이 없습니다.</p>}
      {list.length > 0 && (
        <table className="table">
          <thead><tr><th>학생</th><th>학교·학년</th><th>장수</th><th>최근</th></tr></thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.code}>
                <td><Link href={`/admin/scans/${s.code}`}>{s.name}</Link> <span className="muted">{s.code}</span></td>
                <td>{[s.school, s.grade].filter(Boolean).join(' ')}</td>
                <td>{s.n}</td>
                <td>{fmt(s.last)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
