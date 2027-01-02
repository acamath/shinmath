-- 학부모 문자 (관리자만). sent_at이 비어 있으면 쓰는 중인 글(학생마다 하나), 있으면 보낸 문자. 예전 message_drafts를 대신함
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  student_name text not null,
  body text not null default '' check (char_length(body) <= 4000),
  images text[] not null default '{}' check (cardinality(images) <= 5),   -- messages 보관함의 파일 이름
  sent_at timestamptz,
  updated_at timestamptz not null default now(),
  foreign key (phone, student_name) references public.student_cards (phone, student_name) on update cascade on delete cascade
);
create unique index if not exists messages_draft on public.messages (phone, student_name) where sent_at is null;
create index if not exists messages_sent on public.messages (sent_at desc);
alter table public.messages enable row level security;
create policy messages_admin on public.messages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 그림 보관함 (비공개, 서버만 다룸)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('messages', 'messages', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

-- 쓰던 글 옮기기
insert into public.messages (phone, student_name, body, updated_at)
select d.phone, d.student_name, d.body, d.updated_at from public.message_drafts d
join public.student_cards c using (phone, student_name)
where not exists (select 1 from public.messages m where m.phone = d.phone and m.student_name = d.student_name);
