import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function supabaseServer() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // 서버 컴포넌트에서는 쿠키를 쓸 수 없음: proxy 가 세션을 갱신함
          }
        },
      },
    },
  );
}

/** 관리자 + 2단계 인증(aal2)까지 통과했는지. login: 로그인 필요, mfa: Authenticator 앱 코드 필요(또는 처음 등록) */
export async function adminGate() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { state: 'login' as const };
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== 'aal2') return { state: 'mfa' as const };
  const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (data?.role !== 'admin') return { state: 'login' as const };
  return { state: 'ok' as const, supabase, user };
}

/** 관리자(2단계 인증 완료)만 통과. 아니면 null */
export async function requireAdmin() {
  const g = await adminGate();
  return g.state === 'ok' ? { supabase: g.supabase, user: g.user } : null;
}
