-- 신수학: 태블릿 촬영 저장 (학생별 폴더)
-- Supabase > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다. (schema.sql 다음에 한 번)

-- 촬영 기록 한 장 = 한 줄. 학생 폴더 이름은 QR 고유번호(예: 26121203)
create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  student_code text not null,
  student_name text not null,
  school text,
  grade text,
  kind text not null,          -- HW 숙제 / TS 테스트 / BR 독후감
  qr text not null,            -- QR 원문 (나중에 더 뽑아 쓸 때 대비)
  path text not null unique,   -- scans 저장소 안 경로: 고유번호/날짜-시각-종류.jpg
  thumb_path text
);
alter table public.scans enable row level security;

drop policy if exists "관리자 촬영 관리" on public.scans;
create policy "관리자 촬영 관리" on public.scans
  for all using (public.is_admin()) with check (public.is_admin());

create index if not exists scans_student_idx on public.scans (student_code, created_at desc);

-- 사진 저장소 (비공개): scans = 원본, scan-thumbs = 목록용 작은 그림
insert into storage.buckets (id, name, public)
values ('scans', 'scans', false), ('scan-thumbs', 'scan-thumbs', false)
on conflict (id) do nothing;

drop policy if exists "관리자 촬영 사진" on storage.objects;
create policy "관리자 촬영 사진" on storage.objects
  for all to authenticated
  using (bucket_id in ('scans', 'scan-thumbs') and public.is_admin())
  with check (bucket_id in ('scans', 'scan-thumbs') and public.is_admin());
