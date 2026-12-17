import type { Metadata } from 'next';
import Header, { HomeFoot } from '../header';
import ApplyForm from './form';

export const metadata: Metadata = { title: '입학 상담 신청' };

export default function ApplyPage() {
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">입학 상담 신청</h1>
      <ApplyForm />
      <HomeFoot />
    </main>
  );
}
