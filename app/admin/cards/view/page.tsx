import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { sharedOf } from '@/lib/parent-page';
import { CARD_COLS, canOpen, type StudentCard } from '@/lib/student-page';
import ParentView from '../../../my/parent-view';

/** 원장님 미리보기: 학부모 화면과 같은 내용 */
export default async function Preview({ searchParams }: { searchParams: Promise<{ phone?: string; name?: string }> }) {
  const { phone = '', name = '' } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  const { data } = await supabase.from('student_cards').select(`student_name, grade, ${CARD_COLS}`).eq('phone', phone).eq('student_name', name).maybeSingle();
  if (!data) notFound();
  const card = data as unknown as StudentCard & { student_name: string; grade: string | null };
  const [child] = await sharedOf(supabase, phone, [card]);
  return (
    <>
      <p><Link href={`/admin/cards?${new URLSearchParams({ s: `${phone}-${name}` })}`}>← 학생 개인 페이지</Link></p>
      <p className="muted">{canOpen({ phone, name, grade: card.grade }) ? '학부모님께 보이는 화면입니다.' : '미리보기입니다. 학부모님께는 아직 열리지 않았습니다.'}</p>
      <div className="parent-frame"><ParentView child={child} /></div>
    </>
  );
}
