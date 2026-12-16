import Link from 'next/link';
import { redirect } from 'next/navigation';
import Header from '../header';
import { adminGate } from '@/lib/supabase-server';
import { signOut } from '../login/actions';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await adminGate();
  if (admin.state === 'mfa') redirect('/login/mfa');
  if (admin.state !== 'ok') redirect('/login');
  await admin.supabase.rpc('purge_deleted_inquiries'); // 휴지통 30일 지난 것 완전 삭제
  const { count } = await admin.supabase.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', '신규').is('deleted_at', null);
  return (
    <main className="wrap wide">
      <Header>
        <nav className="no-print">
          <Link href="/admin">상담 신청{count ? <span className="badge new" style={{ marginLeft: 6 }}>{count}</span> : null}</Link>
          <Link href="/admin/students">학생</Link>
          <Link href="/admin/assign">숙제 지정</Link>
          <Link href="/admin/stats">통계</Link>
          <Link href="/admin/problems">문항</Link>
          <Link href="/admin/db">문제 DB</Link>
          <Link href="/admin/qr">QR</Link>
          <form action={signOut}><button className="btn ghost small">로그아웃</button></form>
        </nav>
      </Header>
      {count ? (
        <Link href={`/admin?s=${encodeURIComponent('신규')}`} className="notice no-print">
          🔔 아직 확인하지 않은 새 상담 신청이 <b>{count}건</b> 있습니다. 상태를 눌러 내용을 열어 보면 이 알림이 사라집니다.
        </Link>
      ) : null}
      {children}
    </main>
  );
}
