import type { Metadata } from 'next';
import Header from '../header';
import ScheduleTables from './tables';

export const metadata: Metadata = { title: '시간표 및 수업료' };

export default function SchedulePage() {
  return (
    <main className="wrap sched">
      <Header home />
      <ScheduleTables />
    </main>
  );
}
