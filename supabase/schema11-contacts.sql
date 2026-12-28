-- 학부모 문자·통화 요약 (관리자만). 형제는 연락처가 같아 한 번만 저장하고 양쪽 화면에 보여 준다.
create table if not exists public.contact_logs (
  id uuid primary key default gen_random_uuid(),
  phone text not null check (phone ~ '^[0-9]{9,11}$'),           -- 숫자만 (inquiries.parent_phone에서 - 를 뺀 값)
  day date not null,                                             -- 연락한 날 (한국 날짜)
  kind text not null check (kind in ('문자', '통화', '기타')),
  summary text not null check (char_length(summary) between 1 and 2000),
  situation text check (char_length(situation) <= 500),          -- 지금 상황·할 일
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (phone, day, kind)                                      -- 같은 날 다시 정리하면 덮어쓴다
);
alter table public.contact_logs enable row level security;
drop policy if exists contact_logs_admin on public.contact_logs;
create policy contact_logs_admin on public.contact_logs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
