import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { loadClassRecords } from '@/lib/class-record';
import { loadSheets } from '@/lib/lessons';
import StudentCardView from '../student-card';
import { CARD_COLS, loadExtras, type StudentCard } from '@/lib/student-page';
import { purgeFiles } from '@/lib/parent-page';
import { type ContactLog } from '../contact-logs';
import { PAYMENT_COLS, type Payment } from '../payments';
import { MESSAGE_COLS, messagesOf, type Message } from '@/lib/messages';
import { RefreshOnShow } from '../message-box';

/** 학생 개인 페이지 (?s=연락처-이름). 신청서가 없는 학생도 여기서 보임 */
export default async function Cards({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const [, phone, name] = ((await searchParams).s ?? '').match(/^(\d+)-(.+)$/) ?? [];
  if (!phone) redirect('/admin?v=students');
  const { supabase } = (await requireAdmin())!;
  await purgeFiles().catch((e) => console.error('answers purge', e)); // 2주 지난 답안지 삭제
  const [card, logs, records, payments, messages, extras, sheets] = await Promise.all([
    supabase.from('student_cards').select(`grade, ${CARD_COLS}`).eq('phone', phone).eq('student_name', name).maybeSingle(),
    supabase.from('contact_logs').select('id, day, kind, summary, situation').eq('phone', phone).order('day', { ascending: false }).limit(1000),
    loadClassRecords(supabase),
    supabase.from('payments').select(PAYMENT_COLS).eq('phone', phone).eq('student_name', name).order('month', { ascending: false }).order('created_at', { ascending: false }).limit(1000),
    supabase.from('messages').select(MESSAGE_COLS).eq('phone', phone).eq('student_name', name).order('sent_at', { ascending: false, nullsFirst: true }).limit(1000),
    loadExtras(supabase, phone),
    loadSheets(supabase, name),
  ]);
  const c = card.data as unknown as (StudentCard & { grade: string | null }) | null;
  if (!card.error && !c) redirect('/admin?v=students');
  return (
    <>
      <RefreshOnShow />
      <p className="no-print"><Link href="/admin?v=students">← 학생</Link></p>
      {!c ? <p className="error">불러오기 실패: {card.error?.message}</p> : (
        <StudentCardView card={c} name={name} grade={c.grade} phone={phone} logs={logs.error ? null : (logs.data as ContactLog[])} record={records?.(phone, name) ?? null}
          payments={payments.error ? null : (payments.data as Payment[])} messages={messages.error ? null : messagesOf(messages.data as Message[], phone, name)}
          extra={extras?.(phone, name) ?? null} sheets={sheets} />
      )}
    </>
  );
}
