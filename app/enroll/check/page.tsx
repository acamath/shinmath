import type { Metadata } from 'next';
import Header, { HomeFoot } from '../../header';
import EnrollCheckForm from './form';

export const metadata: Metadata = { title: '정규수업 신청 확인·변경' };

export default function EnrollCheckPage() {
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">정규수업 신청 확인·변경</h1>
      <EnrollCheckForm />
      <HomeFoot />
    </main>
  );
}
