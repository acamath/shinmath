import { saveCard } from './student-card-actions';
import { LogItems, type ContactLog } from './contact-logs';

export type StudentCard = {
  auto_basic: string[]; auto_study: string[]; auto_request: string[]; auto_todo: string[];
  own_basic: string[] | null; own_study: string[] | null; own_request: string[] | null; own_todo: string[] | null;
};

const ROWS = [['basic', '기본정보'], ['study', '학습정보'], ['request', '요청사항'], ['todo', '챙길 일']] as const;

/** 학생 정리표. 원장님이 고친 칸은 own_*, 나머지는 자동 정리(auto_*) */
export default function StudentCardView({ card, name, grade, phone, inquiryId, logs }: {
  card: StudentCard; name: string; grade: string | null; phone: string; inquiryId?: string; logs: ContactLog[];
}) {
  const lines = (k: (typeof ROWS)[number][0]) => card[`own_${k}`] ?? card[`auto_${k}`];
  return (
    <section className="student-card">
      <h2>{grade ? `(${grade}) ` : ''}{name}</h2>
      <table>
        <tbody>
          {ROWS.filter(([k]) => k !== 'todo' || lines(k).length > 0).map(([k, label]) => (
            <tr key={k} className={k}>
              <th scope="row">{label}</th>
              <td><ul>{lines(k).map((t, i) => <li key={i}>{t}</li>)}</ul></td>
            </tr>
          ))}
          {logs.length > 0 && (
            <tr className="logs">
              <th scope="row">연락 기록</th>
              <td>
                <LogItems logs={logs.slice(0, 2)} />
                {logs.length > 2 && (
                  <details><summary>지난 기록 {logs.length - 2}건 더 보기</summary><LogItems logs={logs.slice(2)} /></details>
                )}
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
