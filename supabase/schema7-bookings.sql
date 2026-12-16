-- 상담 예약 달력 (관리자만). SQL Editor에서 한 번 실행
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  start_time time not null,
  minutes int not null default 30 check (minutes between 30 and 180 and minutes % 30 = 0),
  student_name text not null,
  info text,
  memo text,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists bookings_day on public.bookings (day, start_time);
alter table public.bookings enable row level security;
drop policy if exists "관리자 예약" on public.bookings;
create policy "관리자 예약" on public.bookings
  for all using (public.is_admin()) with check (public.is_admin());

-- 첫 예약: 12월 21일(월) 오후 3시 김규민 (2027년 호수중 1학년)
insert into public.bookings (day, start_time, minutes, student_name, info)
select '2026-12-21', '15:00', 30, '김규민', '호수중 1학년 예정'
where not exists (select 1 from public.bookings where day = '2026-12-21' and student_name = '김규민');
