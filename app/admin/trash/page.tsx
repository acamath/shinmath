import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import InquiryList from '../inquiry-list';

const KEEP_DAYS = 30;
const fmt = (d: string) =>
  new Date(d).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function TrashPage() {
  const admin = (await requireAdmin())!;
  const { data: rows, error } = await admin.supabase
    .from('inquiries')
    .select('id, created_at, deleted_at, student_name, grade, parent_phone, status, answers')
    .not('deleted_at', 'is', null)
    .order('deleted_at', { ascending: false })
    .limit(300);
  const now = Date.now();
  return (
    <>
      <h1 className="page">휴지통</h1>
      <p className="trash-link"><Link href="/admin/inquiries">← 상담 신청으로</Link></p>
      <p className="muted" style={{ textAlign: 'center' }}>삭제한 신청은 {KEEP_DAYS}일 동안 여기 보관되고, 그 뒤 자동으로 완전히 지워집니다.</p>
      {error && <p className="error">불러오기 실패: {error.message}</p>}
      {rows && rows.length === 0 && <p className="muted" style={{ textAlign: 'center' }}>휴지통이 비어 있습니다.</p>}
      {rows && rows.length > 0 && (
        <InquiryList
          trash
          rows={rows.map((r) => ({
            id: r.id, created: fmt(r.created_at), student_name: r.student_name, grade: r.grade, parent_phone: r.parent_phone,
            school: r.answers?.school ?? '', status: r.status,
            left: Math.max(0, KEEP_DAYS - Math.floor((now - new Date(r.deleted_at).getTime()) / 86400000)),
          }))}
        />
      )}
    </>
  );
}
