import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { STATUSES } from '@/lib/questions';

const fmt = (d: string) =>
  new Date(d).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams;
  const admin = (await requireAdmin())!;
  let query = admin.supabase.from('inquiries').select('id, created_at, student_name, grade, parent_phone, status, answers').order('created_at', { ascending: false }).limit(300);
  if (s && (STATUSES as readonly string[]).includes(s)) query = query.eq('status', s);
  const { data: rows, error } = await query;

  return (
    <>
      <h1 className="page">입학 상담 신청</h1>
      <div className="filters">
        <Link href="/admin" className={!s ? 'on' : ''}>전체</Link>
        {STATUSES.map((st) => (
          <Link key={st} href={`/admin?s=${encodeURIComponent(st)}`} className={s === st ? 'on' : ''}>{st}</Link>
        ))}
      </div>
      {error && <p className="error">불러오기 실패: {error.message}</p>}
      {rows && rows.length === 0 && <p className="muted">아직 신청이 없습니다.</p>}
      {rows && rows.length > 0 && (
        <>
          <table className="table responsive">
            <thead><tr><th>접수</th><th>학생</th><th>학년</th><th>연락처</th><th>희망 요일</th><th>상태</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{fmt(r.created_at)}</td>
                  <td><Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link></td>
                  <td>{r.grade}</td>
                  <td><a href={`tel:${r.parent_phone}`}>{r.parent_phone}</a></td>
                  <td>{([] as string[]).concat(r.answers?.preferred_days ?? []).join(', ')}</td>
                  <td><span className={`badge ${r.status === '신규' ? 'new' : ''}`}>{r.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mobile-list">
            {rows.map((r) => (
              <Link key={r.id} className="card" href={`/admin/inquiries/${r.id}`}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <h2>{r.student_name} · {r.grade}</h2>
                  <span className={`badge ${r.status === '신규' ? 'new' : ''}`}>{r.status}</span>
                </div>
                <p>{fmt(r.created_at)} · {r.parent_phone}</p>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
