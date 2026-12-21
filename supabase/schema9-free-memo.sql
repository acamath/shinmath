-- 무료수업 확인·변경 페이지에 '현재까지 했던 수학공부'와 학부모 메모 추가 (schema8 다음에 한 번 실행)
-- Supabase > SQL Editor 에 붙여넣고 Run 하면 됩니다. (여러 번 실행해도 안전)
drop function if exists public.free_lookup(text, text);
drop function if exists public.free_update(text, text, text[]);

-- 조회: 시간 칸(여러 번 냈으면 합쳐서) + 가장 최근 메모·수학공부
create or replace function public.free_lookup(p_name text, p_last4 text)
returns table (grade text, free jsonb, memo text, history jsonb)
language sql
security definer
set search_path = public
as $$
  select (array_agg(i.grade order by i.created_at desc))[1],
         coalesce((select jsonb_agg(distinct s order by s) from public.inquiries j, jsonb_array_elements_text(j.answers->'free') s
                   where j.student_name = trim(p_name) and right(regexp_replace(j.parent_phone, '\D', '', 'g'), 4) = p_last4
                     and j.answers->>'kind' = '12월 무료수업' and j.deleted_at is null), '[]'::jsonb),
         (array_agg(i.answers->>'parent_memo' order by i.created_at desc))[1],
         (array_agg(i.answers->'history' order by i.created_at desc))[1]
  from public.inquiries i
  where i.student_name = trim(p_name) and p_last4 ~ '^\d{4}$'
    and right(regexp_replace(i.parent_phone, '\D', '', 'g'), 4) = p_last4
    and i.answers->>'kind' = '12월 무료수업' and i.deleted_at is null
  having count(*) > 0;
$$;

-- 변경: 가장 최근 신청에 새 시간·수학공부·메모 저장 (중복으로 낸 예전 신청은 휴지통으로)
create or replace function public.free_update(p_name text, p_last4 text, p_free text[], p_memo text, p_history text[])
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_last4 !~ '^\d{4}$' or coalesce(array_length(p_free, 1), 0) not between 1 and 60 then
    return false;
  end if;
  select id into v_id from public.inquiries
  where student_name = trim(p_name) and right(regexp_replace(parent_phone, '\D', '', 'g'), 4) = p_last4
    and answers->>'kind' = '12월 무료수업' and deleted_at is null
  order by created_at desc limit 1;
  if v_id is null then
    return false;
  end if;
  update public.inquiries
    set answers = (jsonb_set(answers, '{free}', to_jsonb(p_free)) - 'parent_memo' - 'history')
                  || jsonb_build_object('changed_at', now())
                  || case when coalesce(trim(p_memo), '') = '' then '{}'::jsonb
                          else jsonb_build_object('parent_memo', left(trim(p_memo), 1000)) end
                  || case when coalesce(array_length(p_history, 1), 0) = 0 then '{}'::jsonb
                          else jsonb_build_object('history', to_jsonb(p_history[1:400])) end
    where id = v_id;
  update public.inquiries set deleted_at = now()
    where id <> v_id and student_name = trim(p_name) and right(regexp_replace(parent_phone, '\D', '', 'g'), 4) = p_last4
      and answers->>'kind' = '12월 무료수업' and deleted_at is null;
  return true;
end;
$$;

revoke all on function public.free_lookup(text, text) from public;
revoke all on function public.free_update(text, text, text[], text, text[]) from public;
grant execute on function public.free_lookup(text, text) to anon, authenticated;
grant execute on function public.free_update(text, text, text[], text, text[]) to anon, authenticated;
