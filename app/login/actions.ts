'use server';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { supabaseServer } from '@/lib/supabase-server';
import { findAdmin, lockedMinutes, recordResult } from '@/lib/admin-code-login';

/** 로그인 뒤 갈 곳: 로그인 전에 열려던 관리자 화면(있으면), 아니면 /admin */
async function afterLogin() {
  const jar = await cookies();
  const to = jar.get('after_login')?.value ?? '';
  jar.delete('after_login');
  return /^\/admin(\/[\w\-/%]*)?$/.test(to) ? to : '/admin';
}

export async function signIn(_prev: { error?: string }, form: FormData) {
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get('email') ?? ''),
    password: String(form.get('password') ?? ''),
  });
  if (error) return { error: '이메일 또는 비밀번호가 맞지 않습니다.' };
  redirect('/admin/login/mfa'); // 다음 단계: Authenticator 앱 6자리 코드
}

/** Authenticator 앱 6자리 코드 확인 (처음 등록할 때도 같음) */
export async function verifyMfa(_prev: { error?: string; at?: number }, form: FormData) {
  const supabase = await supabaseServer();
  const factorId = String(form.get('factorId') ?? '');
  const code = String(form.get('code') ?? '').replace(/\D/g, '');
  if (code.length !== 6) return { error: '6자리 숫자를 입력해 주세요.' };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: '틀렸습니다', at: Date.now() };
  redirect(await afterLogin());
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect('/admin/login');
}

/** Authenticator 앱 6자리 숫자만으로 원장님 계정 로그인 (Authenticator 앱 등록 후) */
export async function signInWithCode(_prev: { error?: string; at?: number }, form: FormData) {
  const code = String(form.get('code') ?? '').replace(/\D/g, '');
  if (code.length !== 6) return { error: '6자리 숫자를 입력해 주세요.' };
  const admin = await findAdmin();
  if (!admin?.factorId) return { error: 'Authenticator 앱이 아직 등록되지 않았습니다.' };
  const wait = lockedMinutes((admin.user.app_metadata ?? {}) as { locked_until?: string });
  if (wait) return { error: `여러 번 틀려서 잠겼습니다. ${wait}분 뒤에 다시 해 주세요.` };

  // 비밀번호 대신 서버에서 1회용 로그인 토큰을 만들어 세션을 연 뒤, Authenticator 앱 숫자로 확인
  const { data: link, error: linkErr } = await admin.db.auth.admin.generateLink({ type: 'magiclink', email: admin.user.email! });
  if (linkErr || !link.properties?.hashed_token) return { error: '로그인을 준비하지 못했습니다. 잠시 후 다시 해 주세요.' };
  const supabase = await supabaseServer();
  const { error: otpErr } = await supabase.auth.verifyOtp({ type: 'magiclink', token_hash: link.properties.hashed_token });
  if (otpErr) return { error: '로그인을 준비하지 못했습니다. 잠시 후 다시 해 주세요.' };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: admin.factorId, code });
  if (error) {
    await supabase.auth.signOut();
    const r = await recordResult(admin, false);
    return { error: r.locked ? '여러 번 틀려서 15분 동안 잠겼습니다.' : '틀렸습니다', at: Date.now() };
  }
  await recordResult(admin, true);
  redirect(await afterLogin());
}
