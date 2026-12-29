import { requireAdmin } from '@/lib/supabase-server';
import StudentCardView, { type StudentCard } from '../student-card';
import ContactLogs, { type ContactLog } from '../contact-logs';

const GRADES = ['초1', '초2', '초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3'];
const order = (g: string | null) => { const i = GRADES.indexOf(g ?? ''); return i < 0 ? GRADES.length : i; };

/** 학생 정리표 모아 보기. 신청서가 없는 학생도 여기서 보임 */
export default async function Cards() {
  const { supabase } = (await requireAdmin())!;
  const [cards, logs] = await Promise.all([
    supabase.from('student_cards').select('phone, student_name, grade, auto_basic, auto_study, auto_request, auto_todo, own_basic, own_study, own_request, own_todo'),
    supabase.from('contact_logs').select('id, phone, day, kind, summary, situation').order('day', { ascending: false }).limit(1000),
  ]);
  const rows = ((cards.data ?? []) as (StudentCard & { phone: string; student_name: string; grade: string | null })[])
    .sort((a, b) => order(a.grade) - order(b.grade) || a.student_name.localeCompare(b.student_name, 'ko'));
  const logsOf = (phone: string) => ((logs.data ?? []) as (ContactLog & { phone: string })[]).filter((l) => l.phone === phone);
  return (
    <>
      <h1 className="page">학생 정리표</h1>
      {(cards.error || logs.error) && <p className="error">불러오기 실패: {(cards.error ?? logs.error)!.message}</p>}
      {rows.map((c) => (
        <div key={`${c.phone}-${c.student_name}`}>
          <StudentCardView card={c} name={c.student_name} grade={c.grade} phone={c.phone} />
          {logsOf(c.phone).length > 0 && (
            <details className="no-print card-logs"><summary>연락 기록 {logsOf(c.phone).length}건</summary><ContactLogs logs={logsOf(c.phone)} /></details>
          )}
        </div>
      ))}
    </>
  );
}
