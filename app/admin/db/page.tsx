import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { problemLabel, publicProblem, type Problem } from '@/lib/grade';
import Card from './card';

type Sp = { g?: string; u?: string; st?: string; q?: string };
const STATUS: Record<string, string> = { all: '전체', none: '미검수', ok: '괜찮음', fix: '수정필요' };

/** 문제 DB (Archive 805식): 왼쪽 학년·단원, 오른쪽 문제 카드, 검수 체크 */
export default async function Db({ searchParams }: { searchParams: Promise<Sp> }) {
  const { supabase } = (await requireAdmin())!;
  const sp = await searchParams;
  const st = sp.st && STATUS[sp.st] ? sp.st : 'all';
  const q = (sp.q ?? '').trim().slice(0, 40);
  const { data: sets } = await supabase.from('problem_sets').select('grade, term, unit_no, unit, kind, n, auto_n').limit(5000);
  // 학년·학기 → 단원
  const tree = new Map<string, Map<number, { unit: string; n: number }>>();
  for (const s of sets ?? []) {
    const k = `${s.grade}|${s.term}`;
    if (!tree.has(k)) tree.set(k, new Map());
    const m = tree.get(k)!;
    const unit = s.kind === 'final' ? '학업 성취도 평가' : String(s.unit).replace(/\s*:\s*$/, '');
    const v = m.get(s.unit_no) ?? { unit, n: 0 };
    v.n += s.auto_n ?? s.n; m.set(s.unit_no, v);
  }
  const keys = [...tree.keys()].sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }));
  const g = sp.g && tree.has(sp.g) ? sp.g : keys[0];
  const u = sp.u ? Number(sp.u) : null;

  let qr = supabase.from('problems').select('*').neq('mode', 'self').order('id').limit(400); // 자기채점은 나중에
  if (q) qr = qr.or(`text.ilike.%${q.replace(/[%,()]/g, '')}%,id.ilike.%${q.replace(/[%,()]/g, '')}%`);
  else if (g) {
    const [gg, tt] = g.split('|');
    qr = qr.eq('grade', gg).eq('term', Number(tt));
    if (u !== null) qr = qr.eq('unit_no', u);
  }
  if (st === 'none') qr = qr.is('review', null);
  else if (st === 'ok' || st === 'fix') qr = qr.eq('review', st);
  const { data: rows, error } = await qr;
  const { count: fixN } = await supabase.from('problems').select('id', { count: 'exact', head: true }).eq('review', 'fix');
  const { count: okN } = await supabase.from('problems').select('id', { count: 'exact', head: true }).eq('review', 'ok');
  const href = (o: Partial<Sp>) => {
    const m = { g, u: u === null ? undefined : String(u), st, q: q || undefined, ...o };
    return '/admin/db?' + new URLSearchParams(Object.entries(m).filter(([, v]) => v !== undefined && v !== '') as [string, string][]).toString();
  };

  return (
    <div className="db">
      <aside className="db-side">
        <form className="db-search" action="/admin/db">
          <input name="q" defaultValue={q} placeholder="본문·번호 검색" aria-label="검색" />
          <input type="hidden" name="st" value={st} />
        </form>
        <div className="db-status">
          <span>괜찮음 <b>{okN ?? 0}</b></span>
          <Link href={href({ st: 'fix', q: undefined })}>수정필요 <b>{fixN ?? 0}</b></Link>
          <a href="/admin/db/export" target="_blank">목록 받기</a>
        </div>
        {keys.map((k) => {
          const [gg, tt] = k.split('|');
          const m = tree.get(k)!;
          const total = [...m.values()].reduce((a, v) => a + v.n, 0);
          const open = k === g && !q;
          return (
            <div key={k} className="db-group">
              <Link className={`db-book${open && u === null ? ' on' : ''}`} href={href({ g: k, u: undefined, q: undefined })}>
                {gg.replace('초', '')}-{tt} 평가책 <small>{total}</small>
              </Link>
              {open && [...m.entries()].sort((a, b) => a[0] - b[0]).map(([no, v]) => (
                <Link key={no} className={`db-unit${u === no ? ' on' : ''}`} href={href({ g: k, u: String(no), q: undefined })}>
                  {v.unit} <small>{v.n}</small>
                </Link>
              ))}
            </div>
          );
        })}
      </aside>
      <section className="db-main">
        <div className="db-head">
          <h1>{q ? `“${q}” 검색` : g ? `${g.split('|')[0].replace('초', '')}-${g.split('|')[1]} ${u !== null ? tree.get(g)?.get(u)?.unit ?? '' : '전체'}` : '문제 DB'}</h1>
          <span className="db-count">{rows?.length ?? 0} 문항{(rows?.length ?? 0) >= 400 ? ' (앞 400개)' : ''}</span>
          <div className="chips">
            {Object.entries(STATUS).map(([k, v]) => <Link key={k} className={`chip ${k === st ? 'on' : ''}`} href={href({ st: k })}>{v}</Link>)}
          </div>
        </div>
        {error && <p className="error">{error.message.includes('review') ? '먼저 Supabase에서 schema4-review.sql 을 실행해 주세요.' : error.message}</p>}
        {(rows ?? []).map((p) => (
          <Card key={p.id} p={publicProblem(p as Problem)} label={problemLabel(p as Problem)} answer={p.answer ?? ''}
            review={p.review ?? null} note={p.review_note ?? ''} />
        ))}
      </section>
    </div>
  );
}
