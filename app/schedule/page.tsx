import type { Metadata } from 'next';
import Link from 'next/link';
import Header, { HomeFoot } from '../header';
import ScheduleTables from './tables';

export const metadata: Metadata = { title: '시간표 및 수업료' };

export default function SchedulePage() {
  return (
    <main className="wrap sched">
      <Header />
      <ScheduleTables />
      <Link className="btn block enroll-go no-print" href="/enroll">정규수업 신청</Link>
      <HomeFoot />
    </main>
  );
}
