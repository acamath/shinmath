-- 신수학 문제풀이 (학생 번호 로그인, 문항, 풀이 기록)
-- Supabase > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다. 여러 번 실행해도 안전합니다.

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  grade text not null,                      -- 초1 ~ 고3 (현재 학년)
  pin text not null unique check (pin ~ '^[0-9]{6}$'),
  active boolean not null default true,
  memo text,
  created_at timestamptz not null default now()
);

create table if not exists public.student_sessions (
  token_hash text primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '60 days'
);

create table if not exists public.login_failures (
  id bigserial primary key,
  ip text not null,
  at timestamptz not null default now()
);
create index if not exists login_failures_ip_at on public.login_failures (ip, at desc);

create table if not exists public.problems (
  id text primary key,                      -- 예: 4-1-01-1-05 (학년학기-단원-회차-번호)
  book text not null,
  grade text not null,                      -- 초4
  term int not null,                        -- 1, 2
  unit_no int not null,
  unit text not null,
  kind text not null,                       -- unit(단원평가) / final(학업성취도)
  round int not null,
  no int not null,
  page int,
  answer text,
  mode text not null default 'self',        -- input(입력칸) / match(선잇기) / choice(○표) / self(스스로 채점)
  blanks jsonb not null default '[]',       -- 입력칸 위치(%)와 정답
  match jsonb,                              -- 선잇기 점 위치와 정답 짝
  choice jsonb,                             -- ○표 칸 위치와 정답
  ratio real,                               -- 이미지 가로/세로
  explain text,
  text text,
  q_path text not null,                     -- Storage 'problems' 버킷 안 경로 (정답 지운 문제)
  a_path text not null,                     -- 정답 보기 이미지
  created_at timestamptz not null default now()
);
create index if not exists problems_book_idx on public.problems (grade, term, unit_no, round, no);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  title text not null,
  problem_ids text[] not null,
  created_at timestamptz not null default now(),
  due_date date
);
create index if not exists assignments_student_idx on public.assignments (student_id, created_at desc);

create table if not exists public.solve_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  assignment_id uuid references public.assignments(id) on delete set null,
  title text not null,
  problem_ids text[] not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  correct int not null default 0,
  total int not null default 0
);
create index if not exists solve_sessions_student_idx on public.solve_sessions (student_id, started_at desc);

create table if not exists public.attempts (
  id bigserial primary key,
  session_id uuid not null references public.solve_sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  problem_id text not null references public.problems(id) on delete cascade,
  given jsonb,
  correct boolean not null,
  mode text not null,                       -- input / match / choice / self / admin(원장 수정)
  created_at timestamptz not null default now(),
  unique (session_id, problem_id)
);
create index if not exists attempts_student_idx on public.attempts (student_id, created_at desc);
create index if not exists attempts_problem_idx on public.attempts (problem_id);

-- 모든 표: 관리자만 직접 읽기/쓰기. 학생 화면은 서버(비밀키)를 거쳐 자기 기록만 다룸.
do $$
declare t text;
begin
  foreach t in array array['students','student_sessions','login_failures','problems','assignments','solve_sessions','attempts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "관리자 전체" on public.%I', t);
    execute format('create policy "관리자 전체" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- 문항 이미지 보관함 (비공개). 관리자만 올리기, 읽기는 서버가 잠깐 쓰는 서명 링크로만.
insert into storage.buckets (id, name, public)
values ('problems', 'problems', false)
on conflict (id) do update set public = false;

drop policy if exists "관리자 문항 업로드" on storage.objects;
create policy "관리자 문항 업로드" on storage.objects
  for insert to authenticated with check (bucket_id = 'problems' and public.is_admin());
drop policy if exists "관리자 문항 수정" on storage.objects;
create policy "관리자 문항 수정" on storage.objects
  for update to authenticated using (bucket_id = 'problems' and public.is_admin());
drop policy if exists "관리자 문항 읽기" on storage.objects;
create policy "관리자 문항 읽기" on storage.objects
  for select to authenticated using (bucket_id = 'problems' and public.is_admin());
drop policy if exists "관리자 문항 삭제" on storage.objects;
create policy "관리자 문항 삭제" on storage.objects
  for delete to authenticated using (bucket_id = 'problems' and public.is_admin());

-- 묶음·통계 보기 (원장님 화면용, 읽는 사람 권한으로 실행)
create or replace view public.problem_sets with (security_invoker = true) as
  select grade, term, book, unit_no, unit, kind, round, count(*)::int as n,
         array_agg(id order by no) as ids,
         count(*) filter (where mode <> 'self')::int as auto_n
  from public.problems group by grade, term, book, unit_no, unit, kind, round;

create or replace view public.student_stats with (security_invoker = true) as
  select s.id, s.name, s.grade, s.pin, s.active, s.created_at,
         count(a.id)::int as attempts,
         count(a.id) filter (where a.correct)::int as correct,
         max(a.created_at) as last_at
  from public.students s left join public.attempts a on a.student_id = s.id
  group by s.id;

create or replace view public.problem_stats with (security_invoker = true) as
  select p.id, p.grade, p.term, p.book, p.unit, p.round, p.no, p.q_path,
         count(a.id)::int as attempts,
         count(a.id) filter (where not a.correct)::int as wrong
  from public.problems p join public.attempts a on a.problem_id = p.id
  group by p.id;
