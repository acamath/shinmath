import type { Metadata } from 'next';
import Header from '../header';
import LoginForm from './form';

export const metadata: Metadata = { title: '로그인' };

export default function LoginPage() {
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">로그인</h1>
      <p className="lead">원장님(관리자) 계정으로 로그인하세요.</p>
      <LoginForm />
    </main>
  );
}
