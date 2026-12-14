import { requireAdmin } from '@/lib/supabase-server';
import Upload from './upload';

export default async function Problems() {
  const { supabase } = (await requireAdmin())!;
  const { data: sets, error } = await supabase.from('problem_sets').select('grade, term, book, n, auto_n').limit(5000);
  const sum = new Map<string, { n: number; auto: number; sets: number }>();
  (sets ?? []).forEach((s) => {
    const k = `${s.grade}-${s.term} ${s.book}`;
    const v = sum.get(k) ?? { n: 0, auto: 0, sets: 0 };
    v.n += s.n; v.auto += s.auto_n; v.sets += 1; sum.set(k, v);
  });
  return (
    <>
      <h1 className="page">문항</h1>
      <Upload />
      {error && <p className="error">{error.message}</p>}
      <table className="table" style={{ marginTop: 20 }}>
        <thead><tr><th>교재</th><th>묶음</th><th>문항</th><th>자동채점</th></tr></thead>
        <tbody>
          {[...sum.entries()].sort().map(([k, v]) => (
            <tr key={k}><td>{k}</td><td>{v.sets}</td><td>{v.n}</td><td>{v.auto} ({Math.round((v.auto / v.n) * 100)}%)</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
