-- 학생별 수업자료(문제지) 저장 + QR 채점 (schema9 다음에 한 번 실행)
-- Supabase > SQL Editor 에 붙여넣고 Run 하면 됩니다. (여러 번 실행해도 안전)
create table if not exists public.worksheets (
  code text primary key,                       -- QR 번호: 만든 날 YYMMDD-순서
  student_name text not null,
  grade text,
  title text not null,
  items jsonb not null default '[]'::jsonb,    -- [{no, part, book, grade, term, unit, page, num, round, answer}]
  total int not null default 0,
  results jsonb not null default '{}'::jsonb,  -- {"1": "O", "2": "X", ...}
  score int,
  scored_at timestamptz,
  memo text,
  created_at timestamptz not null default now()
);
alter table public.worksheets enable row level security;
drop policy if exists worksheets_admin on public.worksheets;
create policy worksheets_admin on public.worksheets for all using (public.is_admin()) with check (public.is_admin());
