import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { STATUSES } from '@/lib/questions';
import InquiryList from '../inquiry-list';

const fmt = (d: string) =>
  new Date(d).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams;
  const admin = (await requireAdmin())!;
  let query = admin.supabase.from('inquiries').select('id, created_at, student_name, grade, parent_phone, status, answers').is('deleted_at', null).order('created_at', { ascending: false }).limit(300);
  if (s && (STATUSES as readonly string[]).includes(s)) query = query.eq('status', s);
  const { data: rows, error } = await query;

  return (
    <>
      <h1 className="page">입학 상담 신청</h1>
      <p className="trash-link"><Link href="/admin/trash">휴지통 →</Link></p>
      <div className="filters">
        <Link href="/admin/inquiries" className={!s ? 'on' : ''}>전체</Link>
        {STATUSES.map((st) => (
          <Link key={st} href={`/admin/inquiries?s=${encodeURIComponent(st)}`} className={s === st ? 'on' : ''}>{st}</Link>
        ))}
      </div>
      {error && <p className="error">불러오기 실패: {error.message}</p>}
      {rows && rows.length === 0 && <p className="muted">아직 신청이 없습니다.</p>}
      {rows && rows.length > 0 && (
        <InquiryList
          rows={rows.map((r) => ({ id: r.id, created: fmt(r.created_at), student_name: r.student_name, grade: r.grade, parent_phone: r.parent_phone, school: r.answers?.kind ?? r.answers?.school ?? '', status: r.status }))}
        />
      )}
    </>
  );
}
