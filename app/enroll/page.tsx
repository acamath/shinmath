import type { Metadata } from 'next';
import Header, { HomeFoot } from '../header';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { loadSeats } from '@/lib/enroll-seats';
import EnrollForm from './form';

export const metadata: Metadata = { title: '정규수업 신청' };

export const dynamic = 'force-dynamic'; // 마감된 반을 그때그때 확인

export default async function EnrollPage() {
  const { full } = await loadSeats(supabaseAdmin());
  return (
    <main className="wrap sched">
      <Header />
      <h1 className="page">정규수업 신청</h1>
      <EnrollForm full={full} />
      <HomeFoot />
    </main>
  );
}
