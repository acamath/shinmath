-- 학생 개인 페이지: 원장님이 체크한 줄만 학부모에게 보임. 여러 번 실행해도 안전합니다.
alter table public.student_cards
  add column if not exists auto_plan text[] not null default '{}',   -- 공부 방향
  add column if not exists auto_good text[] not null default '{}',   -- 강점
  add column if not exists auto_weak text[] not null default '{}',   -- 약점
  add column if not exists own_plan text[],
  add column if not exists own_good text[],
  add column if not exists own_weak text[];

-- 날짜별 수업 기록
create table if not exists public.student_records (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  student_name text not null,
  day date not null,
  lines text[] not null default '{}',
  file text,                       -- answers 보관함의 답안지 파일
  file_expires_at timestamptz,     -- 올린 날(체크하면 체크한 날)부터 2주 뒤 삭제
  created_at timestamptz not null default now(),
  foreign key (phone, student_name) references public.student_cards (phone, student_name) on update cascade on delete cascade
);
create index if not exists student_records_who on public.student_records (phone, student_name, day desc);

-- 체크한 줄. 글자가 그대로인 동안만 보이므로, 내용이 바뀌면 저절로 체크가 풀림
create table if not exists public.student_shares (
  phone text not null,
  student_name text not null,
  part text not null,              -- basic, regular, study, plan, good, weak, rec:<기록 id>, file:<기록 id>
  line text not null,
  created_at timestamptz not null default now(),
  primary key (phone, student_name, part, line),
  foreign key (phone, student_name) references public.student_cards (phone, student_name) on update cascade on delete cascade
);

-- 학부모 번호 6자리. 연락처마다 하나(형제는 같이 봄). 새 번호를 만들면 전에 들어온 사람은 끊김
create table if not exists public.parent_codes (
  phone text primary key,
  code text not null unique check (code ~ '^[0-9]{6}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.parent_page_sessions (
  token_hash text primary key,
  code text not null references public.parent_codes (code) on delete cascade,
  expires_at timestamptz not null
);

-- 관리자만 직접 읽기/쓰기. 학부모 화면은 서버를 거쳐 체크한 줄만 받음
do $$
declare t text;
begin
  foreach t in array array['student_records','student_shares','parent_codes','parent_page_sessions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "관리자 전체" on public.%I', t);
    execute format('create policy "관리자 전체" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- 답안지 보관함 (비공개, 서버가 만든 잠깐 쓰는 링크로만 봄)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('answers', 'answers', false, 31457280, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
