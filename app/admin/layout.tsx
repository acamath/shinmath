import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import Header, { HomeFoot } from '../header';
import { adminGate } from '@/lib/supabase-server';
import AdminNav from './admin-nav';
import { adminApp } from '@/lib/admin-app';
import { dayLabel, timeLabel, todayKST } from '@/lib/bookings';

export const metadata: Metadata = adminApp;
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await adminGate();
  if (admin.state === 'mfa') redirect('/admin/login/mfa');
  if (admin.state !== 'ok') redirect('/admin/login');
  await admin.supabase.rpc('purge_deleted_inquiries'); // 휴지통 30일 지난 것 완전 삭제
  const { count } = await admin.supabase.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', '신규').is('deleted_at', null);
  const { count: changedCount } = await admin.supabase.from('inquiries').select('id', { count: 'exact', head: true }).eq('answers->>change_unseen', 'true').is('deleted_at', null);
  const today = todayKST(), tomorrow = todayKST(1), weekLater = todayKST(7);
  const { data: soon } = await admin.supabase.from('bookings').select('day, start_time, student_name, info')
    .gte('day', today).lte('day', weekLater).order('day').order('start_time');
  return (
    <main className="wrap wide admin">
      <Header />
      <div className="admin-shell">
        <AdminNav newCount={count ?? 0} />
        <div className="admin-body">
          {count ? (
            <Link href={`/admin/inquiries?s=${encodeURIComponent('신규')}`} className="notice no-print">
              🔔 아직 확인하지 않은 새 신청이 <b>{count}건</b> 있습니다. 상태를 눌러 내용을 열어 보면 이 알림이 사라집니다.
            </Link>
          ) : null}
          {changedCount ? (
            <Link href="/admin/enroll" className="notice no-print">
              ✏️ 정규수업 신청을 바꾼 학생이 <b>{changedCount}명</b> 있습니다. 이름을 눌러 내용을 열어 보면 이 알림이 사라집니다.
            </Link>
          ) : null}
          {soon?.length ? (
            <Link href={`/admin/calendar?d=${soon[0].day}`} className="notice no-print">
              {soon.map((b, i) => (
                <span key={i} style={{ display: 'block' }}>
                  📅 <b>{b.day === today ? '오늘' : b.day === tomorrow ? '내일' : dayLabel(b.day)} {timeLabel(b.start_time)}</b> {b.student_name}{b.info ? ` (${b.info})` : ''} 상담
                </span>
              ))}
            </Link>
          ) : null}
          {children}
          <HomeFoot />
        </div>
      </div>
    </main>
  );
}
