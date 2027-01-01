-- 수업료 입금 기록 (관리자만). 안내하면 한 줄, 입금을 확인하면 paid_on을 채움
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  phone text not null check (phone ~ '^[0-9]{9,11}$'),
  student_name text not null check (char_length(student_name) between 1 and 50),
  month date not null check (extract(day from month) = 1),       -- 몇 월 수업료인지 (그 달 1일)
  amount int not null check (amount between 0 and 10000000),
  account text check (char_length(account) <= 100),              -- 입금 계좌
  paid_on date,                                                  -- 비어 있으면 입금 확인 전
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_student on public.payments (phone, student_name, month desc);
alter table public.payments enable row level security;
drop policy if exists payments_admin on public.payments;
create policy payments_admin on public.payments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
