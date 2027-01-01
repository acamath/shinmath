-- 학부모에게 보낼 문자 글 (관리자만). 학생마다 하나, PC에서 저장하고 휴대폰에서 문자 창으로 엶
create table if not exists public.message_drafts (
  phone text not null check (phone ~ '^[0-9]{9,11}$'),
  student_name text not null check (char_length(student_name) between 1 and 50),
  body text not null check (char_length(body) between 1 and 4000),
  updated_at timestamptz not null default now(),
  primary key (phone, student_name)
);
alter table public.message_drafts enable row level security;
create policy message_drafts_admin on public.message_drafts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
