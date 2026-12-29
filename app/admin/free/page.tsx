import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { FREE_DAYS, FREE_TIMES, freeClassOf, hm, todayKST, fmtKST } from '@/lib/free';
import { toggleAbsent } from '../inquiries/[id]/actions';

/** 무료수업 신청을 날짜×시간 표로 (같은 칸에 여러 명 가능) */
export default async function FreeAdmin() {
  const admin = (await requireAdmin())!;
  const { data: rows, error } = await admin.supabase.from('inquiries').select('id, student_name, grade, parent_phone, answers')
    .eq('answers->>kind', '12월 무료수업').is('deleted_at', null).order('created_at');
  const today = todayKST();
  const isAbsent = (r: { answers?: { absent?: string[] } }, day: string) => (r.answers?.absent ?? []).includes(day);
  const at = (slot: string) => (rows ?? []).filter((r) => ((r.answers?.free ?? []) as string[]).includes(slot));
  // 반 구성: 같은 학생(이름+연락처)은 가장 최근 신청 하나만, 교과 진도의 다음 학기 과정으로 묶음
  const latest = new Map<string, NonNullable<typeof rows>[number]>();
  (rows ?? []).forEach((r) => latest.set(`${r.student_name}|${String(r.parent_phone ?? '').replace(/\D/g, '')}`, r));
  const classes = new Map<string, { rank: number; kids: { r: NonNullable<typeof rows>[number]; done: string }[] }>();
  [...latest.values()].forEach((r) => {
    const c = freeClassOf(r.answers?.history);
    const key = c.next ? `${c.next} 과정반` : '수학공부 미입력';
    const box = classes.get(key) ?? { rank: c.rank, kids: [] };
    box.kids.push({ r, done: c.done });
    classes.set(key, box);
  });
  const classRows = [...classes.entries()].sort((a, b) => b[1].rank - a[1].rank);
  return (
    <>
      <h1 className="page">12월 무료수업 <span className="muted">({rows?.length ?? 0}명)</span></h1>
      {error && <p className="error">불러오기 실패: {error.message}</p>}
      <div style={{ overflowX: 'auto' }}>
        <table className="free-slots free-times">
          <thead>
            <tr><th />{FREE_DAYS.map((d) => <th key={d.key}>{d.label}({d.dow})</th>)}</tr>
          </thead>
          <tbody>
            {FREE_TIMES.map((t) => (
              <tr key={t}>
                <td className="t">{hm(t)}</td>
                {FREE_DAYS.map((d) => (
                  <td key={d.key}>
                    {at(`${d.key} ${t}`).map((r) => (
                      <span key={r.id} className={isAbsent(r, d.key) ? 'absent' : undefined}>
                        <Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link> <small className="muted">{r.grade}</small>{r.answers?.parent_memo ? ' 📝' : ''}
                        {d.key <= today && (
                          <form action={toggleAbsent} className="absent-form">
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="day" value={d.key} />
                            <button type="submit" className={isAbsent(r, d.key) ? 'absent-btn on' : 'absent-btn'} title="결석 표시 켜기/끄기">결석</button>
                          </form>
                        )}
                      </span>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 style={{ marginTop: 28 }}>반 구성 <span className="muted">({latest.size}명, 교과 진도 기준)</span></h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="free-slots free-classes">
          <thead><tr><th>반</th><th>학생 (2027 학년)</th><th>공부한 곳까지</th></tr></thead>
          <tbody>
            {classRows.map(([name, box]) => (
              <tr key={name}>
                <td className="t">{name}</td>
                <td>{box.kids.map(({ r }, i) => (
                  <span key={r.id}>{i > 0 && ', '}<Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link>({r.grade})</span>
                ))}</td>
                <td className="muted">{box.kids.map(({ done }) => done || '-').join(' / ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(rows ?? []).some((r) => r.answers?.parent_memo) && (
        <>
          <h2 style={{ marginTop: 28 }}>학부모 메모</h2>
          <dl className="dl">
            {(rows ?? []).filter((r) => r.answers?.parent_memo).map((r) => (
              <div key={r.id} style={{ display: 'contents' }}>
                <dt><Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link></dt>
                <dd style={{ whiteSpace: 'pre-wrap' }}>{r.answers.parent_memo}{r.answers.parent_memo_at && <small className="muted memo-at">{fmtKST(r.answers.parent_memo_at)}</small>}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </>
  );
}
