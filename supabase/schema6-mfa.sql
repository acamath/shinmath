-- 관리자 2단계 인증: 데이터베이스에서도 인증 앱 코드까지 확인한 로그인(aal2)만 관리자로 인정
-- 원장님이 인증 앱 등록을 마친 "뒤에" Supabase > SQL Editor 에서 Run 하세요.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
