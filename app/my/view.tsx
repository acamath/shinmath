import type { Child } from '@/lib/parent-page';
import { KEEP_DAYS, dayText } from '@/lib/student-page';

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
      {records.map((r) => (
        <div key={r.id} className="card rec-card">
          <h3>{dayText(r.day)}</h3>
          {r.lines.length > 0 && <ul>{r.lines.map((t, i) => <li key={i}>{t}</li>)}</ul>}
          {r.file && <a className="btn ghost small" href={`/my/file/${r.id}`} target="_blank">답안지 보기</a>}
        </div>
      ))}
      {records.some((r) => r.file) && <p className="muted">답안지는 {KEEP_DAYS / 7}주 뒤 이 화면에서 삭제됩니다.</p>}
    </section>
  );
}
