import type { Metadata } from 'next';
import Header, { HomeFoot } from '../header';
import LoginForm from './form';
import CodeForm from './code-form';
import { findAdmin } from '@/lib/admin-code-login';

export const metadata: Metadata = { title: '로그인' };
export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const admin = await findAdmin().catch(() => null);
  if (admin?.factorId) {
    return (
      <main className="wrap">
        <Header />
        <h1 className="page">관리자</h1>
        <p className="lead" style={{ textAlign: 'center' }}>Authenticator 앱의 <b>신수학</b> 6자리 숫자를 입력하세요.</p>
        <CodeForm />
        <HomeFoot />
      </main>
    );
  }
  // Authenticator 앱 등록 전(처음 한 번): 이메일·비밀번호로 들어가 Authenticator 앱을 등록
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">로그인</h1>
      <p className="lead">처음 한 번만 원장님 이메일과 비밀번호로 로그인한 뒤 Authenticator 앱을 등록합니다.</p>
      <LoginForm />
      <HomeFoot />
    </main>
  );
}
