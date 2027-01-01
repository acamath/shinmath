-- 무료수업 종료: 로그인 없이 이름+연락처 끝 4자리로 신청을 보고 바꾸던 기능을 막음 (신청 기록은 그대로)
-- 되돌리기: revoke 를 grant 로, from 을 to 로
revoke execute on function public.free_lookup(text, text) from anon, authenticated;
revoke execute on function public.free_update(text, text, text[], text, text[]) from anon, authenticated;
