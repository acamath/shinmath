'use server';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase-server';

export async function signIn(_prev: { error?: string }, form: FormData) {
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get('email') ?? ''),
    password: String(form.get('password') ?? ''),
  });
  if (error) return { error: '이메일 또는 비밀번호가 맞지 않습니다.' };
  redirect('/login/mfa'); // 다음 단계: 인증 앱 6자리 코드
}

/** 인증 앱 6자리 코드 확인 (처음 등록할 때도 같음) */
export async function verifyMfa(_prev: { error?: string }, form: FormData) {
  const supabase = await supabaseServer();
  const factorId = String(form.get('factorId') ?? '');
  const code = String(form.get('code') ?? '').replace(/\D/g, '');
  if (code.length !== 6) return { error: '6자리 숫자를 입력해 주세요.' };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: '코드가 맞지 않습니다. 인증 앱의 새 숫자로 다시 입력해 주세요.' };
  redirect('/admin');
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect('/login');
}
