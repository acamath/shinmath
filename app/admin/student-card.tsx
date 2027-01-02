import Link from 'next/link';
import { saveCard } from './student-card-actions';
import { deleteFile, deleteRecord, renewCode, saveRecord } from './page-actions';
import { LogItems, type ContactLog } from './contact-logs';
import MessageBox from './message-box';
import type { Messages } from '@/lib/messages';
import PaymentRow, { type Payment } from './payments';
import { FileUpload, ShareCheck, type Who } from './share-check';
import type { ClassRecord } from '@/lib/class-record';
import { canOpen, cardLines, dayText, expireText, fileLabel, fileLive, openSections, shareKey, type PageExtra, type StudentCard, type StudentRecord } from '@/lib/student-page';

const EDIT = [['basic', '기본정보'], ['study', '학습정보'], ['plan', '공부 방향'], ['good', '강점'], ['weak', '약점'], ['request', '요청사항'], ['todo', '챙길 일']] as const;

/** items가 없으면(undefined) 불러오지 못한 것, 빈 목록이면 빈칸 */
function Row({ label, items, className }: { label: string; items?: string[]; className?: string }) {
  return (
    <tr className={className}>
      <th scope="row">{label}</th>
      <td>{items ? <ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul> : <span className="muted">불러오지 못했습니다.</span>}</td>
    </tr>
  );
}

function RecordForm({ who, r }: { who: Who; r?: StudentRecord }) {
  return (
    <details className="no-print">
      <summary>{r ? '고치기' : '+ 수업 기록 추가'}</summary>
      <form action={saveRecord}>
        <input type="hidden" name="phone" value={who.phone} />
        <input type="hidden" name="name" value={who.name} />
        <input type="hidden" name="inquiry" value={who.inquiryId ?? ''} />
        {r && <input type="hidden" name="id" value={r.id} />}
        <label className="field"><span className="label">날짜</span><input type="date" name="day" required defaultValue={r?.day} /></label>
        <label className="field">
          <span className="label">내용 <span className="hint">(한 줄에 하나씩)</span></span>
          <textarea name="lines" defaultValue={r?.lines.join('\n')} rows={Math.max(4, (r?.lines.length ?? 0) + 1)} maxLength={4000} />
        </label>
        <div className="row">
          <button className="btn small">저장</button>
          {r && <button className="btn small ghost danger" formAction={deleteRecord} formNoValidate>삭제</button>}
        </div>
      </form>
    </details>
  );
}

/** 학생 개인 페이지. 위쪽 칸은 체크한 줄만 학부모에게 보이고, 아래 칸은 원장님만 봄. extra가 null이면 체크를 불러오지 못한 것 */
export default function StudentCardView({ card, name, grade, phone, inquiryId, logs, record, payments, messages, extra }: {
  card: StudentCard; name: string; grade: string | null; phone: string; inquiryId?: string; logs: ContactLog[]; record: ClassRecord | null; payments: Payment[] | null; messages: Messages | null; extra: PageExtra | null;
}) {
  const who = { phone, name, inquiryId };
  const lines = (k: (typeof EDIT)[number][0]) => cardLines(card, k);
  const checks = (part: string, items: string[]) => [...new Set(items)].map((t) =>
    <ShareCheck key={t} who={who} part={part} line={t} on={extra!.shares.has(shareKey(part, t))} />);
  return (
    <section className="student-card">
      <div className="card-head">
        <h2>{grade ? `(${grade}) ` : ''}{name}</h2>
        <Link className="btn ghost small no-print" prefetch={false} href={`/admin/cards/view?${new URLSearchParams({ phone, name })}`}>학부모 화면 보기</Link>
      </div>
      {extra ? <p className="muted">체크한 줄만 학부모님께 보입니다.</p> : <p className="error">체크와 수업 기록을 불러오지 못했습니다.</p>}
      <table>
        <tbody>
          {openSections(card, record?.regular).map(({ part, label, lines: items }) => (
            extra && items
              ? <tr key={part}><th scope="row">{label}</th><td>{checks(part, items)}</td></tr>
              : <Row key={part} label={label} items={items} />
          ))}
          {extra && (
            <tr className="logs">
              <th scope="row">수업 기록</th>
              <td>
                <FileUpload who={who} />
                {extra.records.map((r, i) => (
                  <div key={r.id} className="rec">
                    {extra.records[i - 1]?.day !== r.day && <b>{dayText(r.day)}</b>}
                    {checks(`rec:${r.id}`, r.lines)}
                    {fileLive(r) && (
                      <div className="file-row">
                        <ShareCheck who={who} part={`file:${r.id}`} line={r.file!} on={extra.shares.has(shareKey(`file:${r.id}`, r.file!))}>{fileLabel(r.file!)} <small className="muted">{expireText(r.file_expires_at!)} 삭제</small></ShareCheck>
                        <a className="btn ghost small no-print" href={`/my/view/${r.id}`} target="_blank">보기</a>
                        <form action={deleteFile} className="no-print">
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="inquiry" value={inquiryId ?? ''} />
                          <button className="btn ghost small danger">지우기</button>
                        </form>
                      </div>
                    )}
                    {(r.lines.length > 0 || !fileLive(r)) && <RecordForm key={`${r.day}${r.lines.join('\n')}`} who={who} r={r} />}
                  </div>
                ))}
                <RecordForm key={extra.records.length} who={who} />
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <h2 className="only">원장님만 보는 칸</h2>
      <table>
        <tbody>
          {extra && canOpen({ phone, name, grade }) && (
            <tr className="no-print">
              <th scope="row">학부모 번호</th>
              <td>
                <form action={renewCode} className="code-form">
                  <input type="hidden" name="phone" value={phone} />
                  <input type="hidden" name="inquiry" value={inquiryId ?? ''} />
                  {extra.code && <b>{extra.code}</b>}
                  <button className="btn ghost small">{extra.code ? '새 번호로 바꾸기' : '번호 만들기'}</button>
                </form>
              </td>
            </tr>
          )}
          <Row label="무료수업" items={record?.free} />
          <PaymentRow payments={payments} who={who} />
          <Row label="요청사항" items={lines('request')} />
          {lines('todo').length > 0 && <Row label="챙길 일" items={lines('todo')} className="todo" />}
          <tr className="no-print">
            <th scope="row">문자</th>
            {/* messages가 null이면 불러오지 못한 것. 저장된 글을 빈 글로 덮어쓰지 않게 칸을 열지 않음 */}
            <td>{!messages ? <span className="muted">불러오지 못했습니다.</span> : <MessageBox phone={phone} name={name} inquiryId={inquiryId} messages={messages} />}</td>
          </tr>
          {logs.length > 0 && (
            <tr className="logs">
              <th scope="row">연락 기록</th>
              <td>
                <LogItems logs={logs} />
              </td>
            </tr>
          )}
          <tr className="no-print">
            <td colSpan={2}>
              <details>
                <summary>고치기</summary>
                <form action={saveCard}>
                  <input type="hidden" name="phone" value={phone} />
                  <input type="hidden" name="name" value={name} />
                  <input type="hidden" name="inquiry" value={inquiryId ?? ''} />
                  {EDIT.map(([k, label]) => (
                    <label key={k} className="field">
                      <span className="label">{label}</span>
                      <textarea name={k} defaultValue={lines(k).join('\n')} rows={Math.max(3, lines(k).length + 1)} maxLength={2000} />
                    </label>
                  ))}
                  <button className="btn">저장</button>
                </form>
              </details>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
