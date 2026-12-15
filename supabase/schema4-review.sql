-- 문제 DB 검수: 괜찮음(ok) / 수정필요(fix) 체크와 메모
alter table public.problems add column if not exists review text check (review in ('ok', 'fix'));
alter table public.problems add column if not exists review_note text;
alter table public.problems add column if not exists reviewed_at timestamptz;
create index if not exists problems_review_idx on public.problems (review);
