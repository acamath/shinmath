-- 신수학 문제풀이: 글자+선그림 문항 (한 번만 실행)
alter table public.problems add column if not exists doc jsonb;
alter table public.problems add column if not exists context jsonb;
