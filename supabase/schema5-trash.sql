-- 상담 신청 휴지통: 삭제하면 deleted_at 이 찍히고 30일 동안 보관, 이후 자동으로 완전 삭제
-- Supabase > SQL Editor 에 붙여넣고 Run 하면 됩니다. (여러 번 실행해도 안전)
alter table public.inquiries add column if not exists deleted_at timestamptz;
create index if not exists inquiries_deleted_at_idx on public.inquiries (deleted_at);

-- 30일 지난 것을 완전 삭제하는 함수 (관리자 화면을 열 때마다 불림)
create or replace function public.purge_deleted_inquiries()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.inquiries where deleted_at < now() - interval '30 days';
$$;
revoke all on function public.purge_deleted_inquiries() from public, anon;
grant execute on function public.purge_deleted_inquiries() to authenticated;
