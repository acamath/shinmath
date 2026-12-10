import Link from 'next/link';
import { redirect } from 'next/navigation';
import Header from '../header';
import { requireAdmin } from '@/lib/supabase-server';
import { signOut } from '../login/actions';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect('/login');
  return (
    <main className="wrap wide">
      <Header>
        <nav className="no-print">
          <Link href="/admin">상담 신청</Link>
          <Link href="/admin/qr">QR 코드</Link>
          <form action={signOut}><button className="btn ghost small">로그아웃</button></form>
        </nav>
      </Header>
      {children}
    </main>
  );
}
