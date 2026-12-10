-- 신수학 1단계: 입학 상담
-- Supabase > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.

-- 사용자 역할 (관리자 / 학부모 / 학생). 2단계에서 학부모·학생 계정도 여기에 들어갑니다.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'parent' check (role in ('admin', 'parent', 'student')),
  name text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

drop policy if exists "본인 프로필 읽기" on public.profiles;
create policy "본인 프로필 읽기" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "관리자 프로필 관리" on public.profiles;
create policy "관리자 프로필 관리" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- 상담 신청
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  student_name text not null check (char_length(student_name) between 1 and 30),
  grade text not null,
  parent_phone text not null check (char_length(parent_phone) between 9 and 20),
  answers jsonb not null default '{}'::jsonb,
  consent boolean not null,
  status text not null default '신규',
  memo text
);
alter table public.inquiries enable row level security;

-- 누구나(로그인 없이) 새 신청을 넣을 수만 있음. 읽기·수정·삭제는 관리자만.
drop policy if exists "누구나 신청" on public.inquiries;
create policy "누구나 신청" on public.inquiries
  for insert to anon, authenticated
  with check (consent = true and status = '신규' and memo is null);

drop policy if exists "관리자 조회" on public.inquiries;
create policy "관리자 조회" on public.inquiries
  for select using (public.is_admin());

drop policy if exists "관리자 수정" on public.inquiries;
create policy "관리자 수정" on public.inquiries
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "관리자 삭제" on public.inquiries;
create policy "관리자 삭제" on public.inquiries
  for delete using (public.is_admin());

create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);
