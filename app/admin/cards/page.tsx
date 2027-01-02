import { requireAdmin } from '@/lib/supabase-server';
import { loadClassRecords } from '@/lib/class-record';
import StudentCardView from '../student-card';
import { CARD_COLS, TEST_GRADE, loadExtras, type StudentCard } from '@/lib/student-page';
import { purgeFiles } from '@/lib/parent-page';
import { type ContactLog } from '../contact-logs';
import { PAYMENT_COLS, type Payment } from '../payments';
import { MESSAGE_COLS, messagesOf, type Message } from '@/lib/messages';
import { RefreshOnShow } from '../message-box';
import CardTabs from './tabs';

const GRADES = ['초1', '초2', '초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '', TEST_GRADE];
const order = (g: string | null) => { const i = GRADES.indexOf(g ?? ''); return i < 0 ? GRADES.indexOf('') : i; };

/** 학생 개인 페이지: 이름 탭을 누르면 그 학생의 모든 정보가 한 박스에 보임. 신청서가 없는 학생도 여기서 보임 */
export default async function Cards({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams;
  const { supabase } = (await requireAdmin())!;
  await purgeFiles().catch((e) => console.error('answers purge', e)); // 2주 지난 답안지 삭제
  const [cards, logs, records, payments, messages, extras] = await Promise.all([
    supabase.from('student_cards').select(`phone, student_name, grade, ${CARD_COLS}`),
    supabase.from('contact_logs').select('id, phone, day, kind, summary, situation').order('day', { ascending: false }).limit(1000),
    loadClassRecords(supabase),
    supabase.from('payments').select(PAYMENT_COLS).order('month', { ascending: false }).order('created_at', { ascending: false }).limit(1000),
    supabase.from('messages').select(MESSAGE_COLS).order('sent_at', { ascending: false, nullsFirst: true }).limit(1000),
    loadExtras(supabase),
  ]);
  const rows = ((cards.data ?? []) as unknown as (StudentCard & { phone: string; student_name: string; grade: string | null })[])
    .sort((a, b) => order(a.grade) - order(b.grade) || a.student_name.localeCompare(b.student_name, 'ko'));
  const logsOf = (phone: string) => ((logs.data ?? []) as (ContactLog & { phone: string })[]).filter((l) => l.phone === phone);
  const paysOf = (phone: string, name: string) => (payments.error ? null : (payments.data as Payment[]).filter((p) => p.phone === phone && p.student_name === name));
  return (
    <>
      <RefreshOnShow />
      <h1 className="page">학생 개인 페이지</h1>
      {(cards.error || logs.error) && <p className="error">불러오기 실패: {(cards.error ?? logs.error)!.message}</p>}
      <CardTabs initial={s} remember items={rows.map((c) => ({
        key: `${c.phone}-${c.student_name}`, name: c.student_name, grade: c.grade,
        card: <StudentCardView card={c} name={c.student_name} grade={c.grade} phone={c.phone} logs={logsOf(c.phone)} record={records?.(c.phone, c.student_name) ?? null} payments={paysOf(c.phone, c.student_name)} messages={messages.error ? null : messagesOf(messages.data as Message[], c.phone, c.student_name)} extra={extras?.(c.phone, c.student_name) ?? null} />,
      }))} />
    </>
  );
}
