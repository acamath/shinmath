import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getStudent } from '@/lib/student-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

export default async function Report({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const st = await getStudent();
  if (!st) redirect('/solve');
  const db = supabaseAdmin();
  const { data: ses } = await db.from('solve_sessions').select('*').eq('id', id).eq('student_id', st.id).maybeSingle();
  if (!ses) redirect('/solve');
  const { data: atts } = await db.from('attempts').select('problem_id, correct').eq('session_id', id);
  const res = new Map((atts ?? []).map((a) => [a.problem_id, a.correct]));
  const correct = [...res.values()].filter(Boolean).length;
  const total = ses.problem_ids.length;
  return (
    <div className="narrow">
      <h1 className="page">성적표</h1>
      <p style={{ textAlign: 'center', margin: '0 0 6px' }}>{ses.title}</p>
      <div className="big-score">{correct}<small> / {total}</small></div>
      <div className="report-grid">
        {(ses.problem_ids as string[]).map((pid, k) => (
          <div key={pid} className={res.get(pid) ? 'ok' : res.has(pid) ? 'no' : ''}>
            <b>{k + 1}</b><span>{res.get(pid) ? '○' : res.has(pid) ? '×' : '-'}</span>
          </div>
        ))}
      </div>
      <p style={{ textAlign: 'center', marginTop: 24 }}><Link className="btn" href="/solve">처음으로</Link></p>
    </div>
  );
}
