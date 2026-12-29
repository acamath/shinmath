-- 학부모 메모 작성시간(answers.parent_memo_at): 메모 내용이 바뀔 때만 시각을 새로 찍음
create or replace function public.free_update(p_name text, p_last4 text, p_free text[], p_memo text, p_history text[])
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_old jsonb;
  v_memo text := left(trim(coalesce(p_memo, '')), 1000);
begin
  if p_last4 !~ '^\d{4}$' or coalesce(array_length(p_free, 1), 0) not between 1 and 60 then
    return false;
  end if;
  select id, answers into v_id, v_old from public.inquiries
  where student_name = trim(p_name) and right(regexp_replace(parent_phone, '\D', '', 'g'), 4) = p_last4
    and answers->>'kind' = '12월 무료수업' and deleted_at is null
  order by created_at desc limit 1;
  if v_id is null then
    return false;
  end if;
  update public.inquiries
    set answers = (jsonb_set(answers, '{free}', to_jsonb(p_free)) - 'parent_memo' - 'parent_memo_at' - 'history')
                  || jsonb_build_object('changed_at', now())
                  || case when v_memo = '' then '{}'::jsonb
                          else jsonb_build_object('parent_memo', v_memo,
                                 'parent_memo_at', case when v_memo = coalesce(v_old->>'parent_memo', '') and v_old ? 'parent_memo_at'
                                                        then v_old->'parent_memo_at' else to_jsonb(now()) end) end
                  || case when coalesce(array_length(p_history, 1), 0) = 0 then '{}'::jsonb
                          else jsonb_build_object('history', to_jsonb(p_history[1:400])) end
    where id = v_id;
  update public.inquiries set deleted_at = now()
    where id <> v_id and student_name = trim(p_name) and right(regexp_replace(parent_phone, '\D', '', 'g'), 4) = p_last4
      and answers->>'kind' = '12월 무료수업' and deleted_at is null;
  return true;
end;
$$;

-- 이미 있는 메모: 마지막 저장 시각(changed_at)을 작성시간으로 (정확한 작성 시각은 기록이 없음)
update public.inquiries
  set answers = answers || jsonb_build_object('parent_memo_at', answers->'changed_at')
  where answers ? 'parent_memo' and not answers ? 'parent_memo_at' and answers ? 'changed_at';
