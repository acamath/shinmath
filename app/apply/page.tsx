import type { Metadata } from 'next';
import Header from '../header';
import ApplyForm from './form';

export const metadata: Metadata = { title: '입학 상담 신청' };

export default function ApplyPage() {
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">입학 상담 신청</h1>
      <p className="lead">3분이면 충분합니다. 남겨 주신 내용을 보고 원장이 직접 연락드릴게요.</p>
      <ApplyForm />
    </main>
  );
}
