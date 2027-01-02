import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { QUESTIONS, STATUSES, formatHistory } from '@/lib/questions';
import { formatFree, fmtKST } from '@/lib/free';
import { ENROLL_KIND, customActive, customDays, fromText, partText, untilOptions, untilText, type Custom } from '@/lib/enroll';
import { CLASSES, courseText, slotText } from '@/lib/schedule';
import { todayKST } from '@/lib/bookings';
import { TimeSelect, UntilSelect } from '../../enroll/exception-fields';
import { loadSeats } from '@/lib/enroll-seats';
import { loadClassRecords } from '@/lib/class-record';
import { loadSheets } from '@/lib/lessons';
import CourseSummary from '../../../enroll/summary';
import { PAYMENT_COLS, type Payment } from '../../payments';
import StudentCardView from '../../student-card';
import { MESSAGE_COLS, messagesOf, type Message } from '@/lib/messages';
import { RefreshOnShow } from '../../message-box';
import { CARD_COLS, loadExtras, type StudentCard } from '@/lib/student-page';
import ContactLogs from '../../contact-logs';
import { updateInquiry, deleteInquiry, saveException } from './actions';

export default async function InquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = (await requireAdmin())!;
  const { data: r } = await admin.supabase.from('inquiries').select('*').eq('id', id).maybeSingle();
  if (!r) notFound();
  // 처음 열어 보면 '신규' → '확인함' (새 신청 알림이 사라짐)
  if (r.status === '신규') {
    await admin.supabase.from('inquiries').update({ status: '확인함' }).eq('id', r.id);
    r.status = '확인함';
  }
  // 학부모가 바꾼 내용을 열어 보면 '변경' 알림이 사라짐
  if (r.answers?.change_unseen) {
    const { change_unseen: _seen, ...rest } = r.answers;
    await admin.supabase.from('inquiries').update({ answers: rest }).eq('id', r.id);
  }
  const answers = (r.answers ?? {}) as Record<string, string | string[]>;
  const waiting = answers.kind === ENROLL_KIND && !r.deleted_at ? (await loadSeats(admin.supabase)).waitingOf(r.id) : [];
  const custom = r.answers?.custom as Custom | undefined;
  const courses = answers.kind === ENROLL_KIND ? CLASSES.filter((c) => (r.answers.course ?? []).includes(c)) : [];
  const changes = (r.answers?.course_changes ?? []) as { at: string; from: string[] }[];
  const phone = String(r.parent_phone).replace(/\D/g, '');
  const { data: cardRow } = await admin.supabase.from('student_cards')
    .select(CARD_COLS)
    .eq('phone', phone).eq('student_name', r.student_name).maybeSingle();
  const card = cardRow as unknown as StudentCard | null;
  const extra = card ? (await loadExtras(admin.supabase, phone))?.(phone, r.student_name) ?? null : null;
  const record = card ? (await loadClassRecords(admin.supabase))?.(phone, r.student_name) ?? null : null;
  const sheets = card ? await loadSheets(admin.supabase, r.student_name) : null;
  const pays = card ? await admin.supabase.from('payments').select(PAYMENT_COLS).eq('phone', phone).eq('student_name', r.student_name)
    .order('month', { ascending: false }).order('created_at', { ascending: false }).limit(200) : null;
  const messages = card ? await admin.supabase.from('messages').select(MESSAGE_COLS).eq('phone', phone).eq('student_name', r.student_name)
    .order('sent_at', { ascending: false, nullsFirst: true }).limit(200) : null;
  const { data: logs, error: logsError } = await admin.supabase.from('contact_logs')
    .select('id, day, kind, summary, situation')
    .eq('phone', phone)
    .order('day', { ascending: false }).order('kind').limit(200);

  return (
    <>
      <p className="no-print"><Link href="/admin/inquiries">← 목록으로</Link></p>
      <h1 className="page">{r.student_name} <span className="muted">(2027년 {r.grade})</span></h1>
      <p className="lead">
        {new Date(r.created_at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })} 접수 ·{' '}
        <a href={`tel:${r.parent_phone}`}>{r.parent_phone}</a> · <a href={`sms:${r.parent_phone}`}>문자</a>
      </p>
      {card && <StudentCardView card={card} name={r.student_name} grade={r.grade} phone={phone} inquiryId={r.id} logs={logs ?? []} record={record} payments={pays && !pays.error ? (pays.data as Payment[]) : null} messages={messages && !messages.error ? messagesOf(messages.data as Message[], phone, r.student_name) : null} extra={extra} sheets={sheets} />}
      {card && <RefreshOnShow />}
      <dl className="dl">
        {answers.free && (
          <>
            <dt>{answers.kind ?? '무료수업'}</dt>
            <dd>{formatFree(([] as string[]).concat(answers.free))}{answers.absent?.length ? <span className="absent-note"> · 결석 {([] as string[]).concat(answers.absent).map((k) => `${Number(k.slice(3))}일`).join(', ')}</span> : null}</dd>
            {answers.parent_memo && (<><dt>학부모 메모</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{answers.parent_memo}{answers.parent_memo_at && <small className="muted memo-at">{fmtKST(String(answers.parent_memo_at))}</small>}</dd></>)}
          </>
        )}
        {QUESTIONS.filter((q) => answers[q.id]).map((q) => (
          <div key={q.id} style={{ display: 'contents' }}>
            <dt>{q.type === 'course' && answers.kind === ENROLL_KIND ? '정규수업 신청' : q.label}</dt>
            <dd>{q.type === 'course' && answers.kind === ENROLL_KIND ? <CourseSummary courses={([] as string[]).concat(answers[q.id])} waiting={waiting} /> : q.type === 'history' ? formatHistory(([] as string[]).concat(answers[q.id])) : ([] as string[]).concat(answers[q.id]).map((v) => (q.type === 'course' ? courseText(v) : v)).join(', ')}{q.id === 'message' && <small className="muted memo-at">{fmtKST(String(answers.message_at ?? r.created_at))}</small>}</dd>
          </div>
        ))}
        {answers.kind === ENROLL_KIND && (<><dt>확인·변경 비밀번호</dt><dd>{answers.pin ?? `${phone.slice(-4)} (연락처 끝 4자리)`}</dd></>)}
        {custom && (<><dt>상담 수업</dt><dd>{customDays(custom.days)} {slotText(custom.label)}{custom.time && ` · ${partText(custom.time)}`}{fromText(custom, todayKST()) && ` · ${fromText(custom, todayKST())}`}{custom.until && ` · ${untilText(custom.until)}`}</dd></>)}
        {changes.length > 0 && (
          <>
            <dt>바꾸기 전 수업</dt>
            <dd>{changes.map((c) => `${new Date(c.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}까지 ${c.from.map(courseText).join(', ')}`).join('\n')}</dd>
          </>
        )}
      </dl>

      {(custom || courses.length > 0) && !r.deleted_at && (
        <form key={JSON.stringify([custom, r.answers.times, r.answers.starts, courses])} className="panel no-print" action={saveException}>
          <input type="hidden" name="id" value={r.id} />
          <b>듣는 시간 <span className="muted">(학부모에게 보이지 않음)</span></b>
          {custom ? (
            <div className="row">
              {customDays(custom.days)} {slotText(custom.label)} <TimeSelect label={custom.label} time={custom.time} />
              {customActive(custom, todayKST()) ? <UntilSelect options={untilOptions(todayKST())} until={custom.until} /> : <span className="muted">기간이 끝났습니다.</span>}
            </div>
          ) : courses.map((c) => (
            <div className="row" key={c}>{courseText(c)} <TimeSelect label={c.split(' ')[0]} time={r.answers.times?.[c]} suffix={`:${c}`} /></div>
          ))}
          {!custom && <label className="row">첫 수업일 <input type="date" name="starts" defaultValue={r.answers.starts ?? ''} /></label>}
          <div className="row"><button className="btn small">저장</button></div>
        </form>
      )}

      {logsError ? <p className="muted">연락 기록을 불러오지 못했습니다.</p> : !card && <ContactLogs logs={logs ?? []} />}

      <form className="panel no-print" action={updateInquiry}>
        <input type="hidden" name="id" value={r.id} />
        <label className="field">
          <span className="label">진행 상태</span>
          <select name="status" defaultValue={r.status}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="label">원장 메모 <span className="hint">(학부모에게 보이지 않음)</span></span>
          <textarea name="memo" defaultValue={r.memo ?? ''} maxLength={4000} />
        </label>
        <div className="row"><button className="btn">저장</button></div>
      </form>

      <form className="no-print" action={deleteInquiry} style={{ marginTop: 28 }}>
        <input type="hidden" name="id" value={r.id} />
        <p className="muted">삭제하면 휴지통에 30일 동안 보관된 뒤 자동으로 완전히 지워집니다.</p>
        <button className="btn ghost small" style={{ color: 'var(--danger)' }}>이 신청 삭제</button>
      </form>
    </>
  );
}
