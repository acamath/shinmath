-- 학생 정리표 (관리자만). auto_* = 신청서·문자에서 자동 정리, own_* = 원장님이 직접 고친 내용(있으면 이것만 보여 주고 자동 정리는 덮어쓰지 않음)
create table if not exists public.student_cards (
  phone text not null check (phone ~ '^[0-9]{9,11}$'),
  student_name text not null,
  grade text,                                                    -- 신청서가 없는 학생은 비어 있을 수 있음
  auto_basic text[] not null default '{}',
  auto_study text[] not null default '{}',
  auto_request text[] not null default '{}',
  auto_todo text[] not null default '{}',                       -- 원장님이 챙길 일
  own_basic text[],
  own_study text[],
  own_request text[],
  own_todo text[],
  auto_at timestamptz,
  own_at timestamptz,
  primary key (phone, student_name)
);
alter table public.student_cards enable row level security;
drop policy if exists student_cards_admin on public.student_cards;
create policy student_cards_admin on public.student_cards
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
