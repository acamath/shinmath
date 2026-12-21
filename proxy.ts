import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// 로그인 세션 쿠키를 갱신하고, 로그인하지 않은 채 /admin 에 오면 /login 으로 보냄
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user && request.nextUrl.pathname.startsWith('/admin')) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    const res = NextResponse.redirect(url);
    // 로그인 후 원래 가려던 관리자 화면으로 (예: 문제지 QR 채점 화면)
    res.cookies.set('after_login', request.nextUrl.pathname, { path: '/', maxAge: 600, httpOnly: true, sameSite: 'lax' });
    return res;
  }
  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/login/:path*'],
};
