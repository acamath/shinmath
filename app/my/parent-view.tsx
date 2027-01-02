import type { Child } from '@/lib/parent-page';
import { dayText, expireText } from '@/lib/student-page';

/** 학부모가 보는 내용. 체크한 줄만 담긴 것을 받아 그리기만 함 */
export default function ParentView({ child }: { child: Child }) {
  const { sections, records } = child.view;
  return (
    <section className="student-card parent">
      <h1 className="page">{child.name} 학생</h1>
      {!sections.length && !records.length && <p className="muted" style={{ textAlign: 'center' }}>아직 올라온 내용이 없습니다.</p>}
      {sections.length > 0 && (
        <table>
          <tbody>
            {sections.map((s) => (
              <tr key={s.label}><th scope="row">{s.label}</th><td><ul>{s.lines.map((t, i) => <li key={i}>{t}</li>)}</ul></td></tr>
            ))}
          </tbody>
        </table>
      )}
      {records.length > 0 && <h2 className="only">수업 기록</h2>}
      {[...new Set(records.map((r) => r.day))].map((day) => {
        const mine = records.filter((r) => r.day === day);
        const lines = mine.flatMap((r) => r.lines);
        return (
          <div key={day} className="card rec-card">
            <h3>{dayText(day)}</h3>
            {lines.length > 0 && <ul>{lines.map((t, i) => <li key={i}>{t}</li>)}</ul>}
            {mine.filter((r) => r.file).map((r) => (
              <p key={r.id}><a className="btn ghost small" href={`/my/view/${r.id}`}>{r.file} 보기</a> <small className="muted">{expireText(r.until!)}에 삭제됩니다.</small></p>
            ))}
          </div>
        );
      })}
    </section>
  );
}
