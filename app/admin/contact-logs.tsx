export type ContactLog = { id: string; day: string; kind: string; summary: string; situation: string | null };

const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' });

/** 학부모 문자·통화 요약. 최근 날짜가 위 */
export default function ContactLogs({ logs }: { logs: ContactLog[] }) {
  return (
    <section className="panel contact-logs">
      <h2>연락 기록</h2>
      {logs.length === 0 && <p className="muted">아직 기록이 없습니다.</p>}
      {logs.map((l) => (
        <article key={l.id}>
          <h3>{dayLabel(l.day)} <small>{l.kind}</small></h3>
          <p>{l.summary}</p>
          {l.situation && <p className="now"><b>지금 상황</b> {l.situation}</p>}
        </article>
      ))}
    </section>
  );
}
