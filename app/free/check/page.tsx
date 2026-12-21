import type { Metadata } from 'next';
import Header, { HomeFoot } from '../../header';
import FreshStart from '../../fresh-start';
import CheckForm from './form';

export const metadata: Metadata = { title: '무료수업 신청 확인·변경' };

export default function FreeCheckPage() {
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">무료수업 신청 확인·변경</h1>
      <CheckForm />
      <HomeFoot />
      <FreshStart />
    </main>
  );
}
