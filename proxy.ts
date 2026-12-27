import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// 로그인 세션 쿠키를 갱신하고, 로그인하지 않은 채 /admin 에 오면 /admin/login 으로 보냄
// /admin/login 은 app/login 화면을 그대로 보여 줌: 관리자 홈 화면 앱(scope /admin) 안에서 로그인까지 되게 하려는 것
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLogin = /^\/admin\/login(\/|$)/.test(pathname);
  const pass = () => {
    if (!isLogin) return NextResponse.next({ request });
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice('/admin'.length);
    return NextResponse.rewrite(url, { request });
  };
  let response = pass();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = pass();
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user && !isLogin && pathname.startsWith('/admin')) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    url.search = '';
    const res = NextResponse.redirect(url);
    // 로그인 후 원래 가려던 관리자 화면으로 (예: 문제지 QR 채점 화면)
    res.cookies.set('after_login', pathname, { path: '/', maxAge: 600, httpOnly: true, sameSite: 'lax' });
    return res;
  }
  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/login/:path*'],
};
