import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Header, { HomeFoot } from '../../header';
import { supabaseServer } from '@/lib/supabase-server';
import MfaForm from './form';

export const metadata: Metadata = { title: 'Authenticator 앱' };
export const dynamic = 'force-dynamic';

export default async function MfaPage() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === 'aal2') redirect('/admin');

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verified = factors?.totp.find((f) => f.status === 'verified');

  if (verified) {
    return (
      <main className="wrap">
        <Header />
        <h1 className="page">관리자</h1>
        <p className="lead" style={{ textAlign: 'center' }}>휴대폰 Authenticator 앱에 보이는 <b>신수학</b> 6자리 숫자를 입력하세요.</p>
        <MfaForm factorId={verified.id} />
        <HomeFoot />
      </main>
    );
  }

  // 처음 한 번: 관리자만 Authenticator 앱 등록
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (profile?.role !== 'admin') redirect('/admin/login');
  for (const f of factors?.all ?? []) if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data: enrolled, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: '신수학', issuer: '신수학' });
  if (error || !enrolled) {
    return (
      <main className="wrap">
        <Header />
        <h1 className="page">관리자</h1>
        <p className="error">Authenticator 앱 등록을 시작하지 못했습니다: {error?.message}</p>
        <HomeFoot />
      </main>
    );
  }
  return (
    <main className="wrap">
      <Header />
      <h1 className="page">Authenticator 앱 등록</h1>
      <ol className="mfa-steps">
        <li>휴대폰 Authenticator 앱에서 <b>+</b>(계정 추가) → <b>QR 코드 스캔</b>을 누르세요. 휴대폰으로 이 화면을 보고 계시면 QR 아래 버튼을 누르세요.</li>
        <li>아래 QR을 찍으면 <b>신수학</b> 항목이 생깁니다.</li>
        <li>앱에 보이는 6자리 숫자를 입력하세요.</li>
      </ol>
      <div className="mfa-qr">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={enrolled.totp.qr_code} alt="Authenticator 앱 등록 QR" width={200} height={200} />
        <p className="mfa-mobile">
          <a className="btn ghost" href={enrolled.totp.uri}>이 휴대폰의 Authenticator 앱에 바로 추가</a>
        </p>
        <details>
          <summary>QR이 안 찍히면</summary>
          <p>앱에서 &lsquo;설정 키 입력&rsquo;을 고르고 이 키를 넣으세요.</p>
          <code>{enrolled.totp.secret}</code>
        </details>
      </div>
      <MfaForm factorId={enrolled.id} />
      <HomeFoot />
    </main>
  );
}
