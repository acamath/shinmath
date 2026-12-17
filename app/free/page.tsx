import type { Metadata } from 'next';
import Header from '../header';
import FreeForm from './form';

export const metadata: Metadata = { title: '12월 무료수업 신청' };

export default function FreePage() {
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">12월 무료수업 신청</h1>
      <FreeForm />
    </main>
  );
}
