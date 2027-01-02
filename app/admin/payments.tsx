import { deletePayment, savePayment } from './payment-actions';

export type Payment = { id: string; phone: string; student_name: string; month: string; amount: number; account: string | null; paid_on: string | null; note: string | null };
export const PAYMENT_COLS = 'id, phone, student_name, month, amount, account, paid_on, note';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const monthLabel = (m: string) => `${m.slice(0, 4)}년 ${Number(m.slice(5, 7))}월`;
const dayLabel = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' });

type Who = { phone: string; name: string; inquiryId?: string };

function PaymentForm({ who, p, account }: { who: Who; p?: Payment; account?: string | null }) {
  return (
    <form action={savePayment} className="pay-form">
      <input type="hidden" name="phone" value={who.phone} />
      <input type="hidden" name="name" value={who.name} />
      <input type="hidden" name="inquiry" value={who.inquiryId ?? ''} />
      {p && <input type="hidden" name="id" value={p.id} />}
      <label>몇 월<input type="month" name="month" required defaultValue={p?.month.slice(0, 7)} /></label>
      <label>금액<input type="text" name="amount" inputMode="numeric" required defaultValue={p?.amount.toLocaleString('ko-KR')} /></label>
      <label className="wide">입금 계좌<input type="text" name="account" maxLength={100} defaultValue={p?.account ?? account ?? ''} /></label>
      <label>입금 날짜<input type="date" name="paid_on" defaultValue={p?.paid_on ?? ''} /></label>
      <label>메모<input type="text" name="note" maxLength={200} defaultValue={p?.note ?? ''} /></label>
      <div className="wide">
        <button className="btn small">저장</button>
        {p && <button className="btn small ghost danger" formAction={deletePayment} formNoValidate>삭제</button>}
      </div>
    </form>
  );
}

/** 한눈에 보이는 수업료 줄: 이번 달부터, 그리고 아직 안 들어온 지난달 */
function summary(payments: Payment[], today: string) {
  const month = today.slice(0, 7);
  const show = payments.filter((p) => p.month.slice(0, 7) >= month || !p.paid_on).sort((a, b) => a.month.localeCompare(b.month));
  const lines = show.map((p) => ({ key: p.id, paid: !!p.paid_on, text: `${Number(p.month.slice(5, 7))}월 수업료 ${p.paid_on ? '납부 완료' : '입금 확인 전'}` }));
  return show.some((p) => p.month.startsWith(month)) ? lines : [...lines, { key: 'none', paid: null, text: `${Number(month.slice(5))}월 수업료 기록 없음` }];
}

/** 학생 개인 페이지의 수업료. 줄을 누르면 금액·계좌·고치기가 펼쳐짐. payments가 null이면 불러오지 못한 것 */
export default function Payments({ payments, who, today }: { payments: Payment[] | null; who: Who; today: string }) {
  if (!payments) return <p className="muted">수업료를 불러오지 못했습니다.</p>;
  return (
    <details className="pay">
      <summary>
        {summary(payments, today).map((l) => <span key={l.key} className={l.paid === null ? 'muted' : l.paid ? 'paid' : 'unpaid'}>{l.text}</span>)}
      </summary>
      {payments.map((p) => (
        <div key={p.id} className="pay-item">
          <p>
            <b>{monthLabel(p.month)}</b> {won(p.amount)}{' '}
            <span className={p.paid_on ? 'paid' : 'unpaid'}>{p.paid_on ? `${dayLabel(p.paid_on)} 입금` : '입금 확인 전'}</span>
          </p>
          {(p.account || p.note) && <p className="muted">{[p.account, p.note].filter(Boolean).join(' · ')}</p>}
          <details className="no-print"><summary>{p.paid_on ? '고치기' : '입금 날짜 넣기 · 고치기'}</summary><PaymentForm who={who} p={p} /></details>
        </div>
      ))}
      <details className="no-print"><summary>+ 수업료 추가</summary><PaymentForm key={payments[0]?.id ?? 'new'} who={who} account={payments[0]?.account} /></details>
    </details>
  );
}
