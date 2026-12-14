import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { publicProblem, type Problem } from '@/lib/grade';
import Preview from './preview';

export default async function View({ searchParams }: { searchParams: Promise<{ b?: string; s?: string }> }) {
  const { supabase } = (await requireAdmin())!;
  const { b, s } = await searchParams;
  const { data: sets } = await supabase.from('problem_sets')
    .select('grade, term, book, unit_no, unit, kind, round, n, auto_n, ids').limit(5000);
  const all = (sets ?? []).sort((x, y) => `${x.grade}-${x.term}`.localeCompare(`${y.grade}-${y.term}`) || x.unit_no - y.unit_no || String(x.kind).localeCompare(String(y.kind)) || x.round - y.round);
  const books = [...new Set(all.map((x) => `${x.grade}-${x.term} ${x.book}`))];
  const book = b ?? books[0];
  const inBook = all.filter((x) => `${x.grade}-${x.term} ${x.book}` === book);
  const key = (x: (typeof all)[number]) => `${x.unit_no}-${x.kind}-${x.round}`;
  const set = inBook.find((x) => key(x) === s);
  let problems: ReturnType<typeof publicProblem>[] = [];
  const answers: Record<string, string> = {};
  if (set) {
    const { data } = await supabase.from('problems').select('*').in('id', set.ids);
    const byId = new Map((data ?? []).map((p) => [p.id, p]));
    for (const id of set.ids) {
      const p = byId.get(id);
      if (p) { problems.push(publicProblem(p as Problem)); answers[id] = p.answer ?? ''; }
    }
  }
  const kindName = (k: string) => (k === 'unit' ? '단원평가' : k === 'final' ? '총정리' : k === 'essay' ? '서술형' : k);

  return (
    <>
      <h1 className="page">문항 미리보기</h1>
      <div className="chips">
        {books.map((x) => (
          <Link key={x} className={`chip ${x === book ? 'on' : ''}`} href={`/admin/problems/view?b=${encodeURIComponent(x)}`}>{x}</Link>
        ))}
      </div>
      <div className="chips">
        {inBook.map((x) => (
          <Link key={key(x)} className={`chip ${key(x) === s ? 'on' : ''}`} href={`/admin/problems/view?b=${encodeURIComponent(book)}&s=${key(x)}`}>
            {x.unit_no}. {x.unit} · {kindName(x.kind)} {x.round}회 ({x.n})
          </Link>
        ))}
      </div>
      {set ? <Preview key={s} problems={problems} answers={answers} /> : <p className="muted">위에서 단원을 고르세요.</p>}
    </>
  );
}
