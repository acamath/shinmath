-- 학생 풀이 학부모 공개 (원장님 PC 프로그램에서 체크한 것만 올라옴, 2주 뒤 삭제)
-- 여러 번 실행해도 안전합니다. 원본은 원장님 PC에 있고 여기에는 줄인 그림만 둡니다.

-- 학생 표에 PC 명단의 고유번호와 학부모 번호를 붙임 (형제는 학부모 번호가 같을 수 있음)
alter table public.students add column if not exists code text;
alter table public.students add column if not exists parent_pin text;
create unique index if not exists students_code_key on public.students (code);
create index if not exists students_parent_pin_idx on public.students (parent_pin);
do $$ begin
  alter table public.students add constraint students_parent_pin_check check (parent_pin ~ '^[0-9]{6}$');
exception when duplicate_object then null; end $$;

create table if not exists public.paper_shares (
  id uuid primary key,                      -- PC 풀이목록.db 의 records.id
  student_id uuid not null references public.students(id) on delete cascade,
  kind text not null default '풀이',
  book text not null default '',
  scope text not null default '',
  day date not null,
  pages int not null default 0,
  upload text,                              -- 지금 보이는 그림 폴더 (papers/<id>/<upload>/1.jpg …)
  pending jsonb,                            -- 올리는 중인 내용
  published_at timestamptz,
  expires_at timestamptz,                   -- 이 시각이 지나면 안 보이고 삭제됨
  created_at timestamptz not null default now()
);
create index if not exists paper_shares_student_idx on public.paper_shares (student_id, day desc);
create index if not exists paper_shares_expires_idx on public.paper_shares (expires_at);

-- 학부모 로그인. 번호를 바꾸면 전에 들어온 사람은 저절로 끊김
create table if not exists public.parent_sessions (
  token_hash text primary key,
  parent_pin text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);

-- PC 프로그램 연결
create table if not exists public.pc_tokens (
  token_hash text primary key,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

-- 관리자만 직접 읽기/쓰기. 학부모 화면과 PC 프로그램은 서버를 거침
do $$
declare t text;
begin
  foreach t in array array['paper_shares','parent_sessions','pc_tokens'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "관리자 전체" on public.%I', t);
    execute format('create policy "관리자 전체" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- 풀이 그림 보관함 (비공개, 서버가 만든 잠깐 쓰는 링크로만 봄)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('papers', 'papers', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
