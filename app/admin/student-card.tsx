import { saveCard } from './student-card-actions';
import { LogItems, type ContactLog } from './contact-logs';
import MessageBox from './message-box';
import PaymentRow, { type Payment } from './payments';
import type { ClassRecord } from '@/lib/class-record';

export type StudentCard = {
  auto_basic: string[]; auto_study: string[]; auto_request: string[]; auto_todo: string[];
  own_basic: string[] | null; own_study: string[] | null; own_request: string[] | null; own_todo: string[] | null;
};

const ROWS = [['basic', '기본정보'], ['study', '학습정보'], ['request', '요청사항'], ['todo', '챙길 일']] as const;

/** items가 없으면(undefined) 불러오지 못한 것, 빈 목록이면 빈칸 */
function Row({ label, items, className }: { label: string; items?: string[]; className?: string }) {
  return (
    <tr className={className}>
      <th scope="row">{label}</th>
      <td>{items ? <ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul> : <span className="muted">불러오지 못했습니다.</span>}</td>
    </tr>
  );
}

/** 학생 정리표. 원장님이 고친 칸은 own_*, 나머지는 자동 정리(auto_*) */
export default function StudentCardView({ card, name, grade, phone, inquiryId, logs, record, payments, draft }: {
  card: StudentCard; name: string; grade: string | null; phone: string; inquiryId?: string; logs: ContactLog[]; record: ClassRecord | null; payments: Payment[] | null; draft: string | null;
}) {
  const lines = (k: (typeof ROWS)[number][0]) => card[`own_${k}`] ?? card[`auto_${k}`];
  return (
    <section className="student-card">
      <h2>{grade ? `(${grade}) ` : ''}{name}</h2>
      <table>
        <tbody>
          <Row label="기본정보" items={lines('basic')} />
          <Row label="정규수업" items={record?.regular} />
          <Row label="무료수업" items={record?.free} />
          <PaymentRow payments={payments} who={{ phone, name, inquiryId }} />
          <Row label="학습정보" items={lines('study')} />
          <Row label="요청사항" items={lines('request')} />
          {lines('todo').length > 0 && <Row label="챙길 일" items={lines('todo')} className="todo" />}
          <tr className="no-print">
            <th scope="row">문자</th>
            {/* draft가 null이면 불러오지 못한 것. 저장된 글을 빈 글로 덮어쓰지 않게 칸을 열지 않음 */}
            <td>{draft === null ? <span className="muted">불러오지 못했습니다.</span> : <MessageBox phone={phone} name={name} inquiryId={inquiryId} saved={draft} />}</td>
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
                  {ROWS.map(([k, label]) => (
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
