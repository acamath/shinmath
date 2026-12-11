import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import { KINDS, kindName, downloadName } from '@/lib/scan';
import { deleteScan } from './actions';

const fmt = (d: string) =>
  new Date(d).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: '2-digit', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function StudentScans({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ k?: string }> }) {
  const { code } = await params;
  const { k } = await searchParams;
  const admin = (await requireAdmin())!;
  let q = admin.supabase.from('scans').select('id, created_at, student_name, school, grade, kind, path, thumb_path')
    .eq('student_code', code).order('created_at', { ascending: false }).limit(1000);
  if (k && k in KINDS) q = q.eq('kind', k);
  const { data: rows, error } = await q;
  const { data: first } = await admin.supabase.from('scans').select('student_name, school, grade').eq('student_code', code).limit(1).maybeSingle();

  const items = await Promise.all((rows ?? []).map(async (r) => {
    const [t, v, d] = await Promise.all([
      admin.supabase.storage.from('scan-thumbs').createSignedUrl(r.thumb_path ?? r.path, 3600),
      admin.supabase.storage.from('scans').createSignedUrl(r.path, 3600),
      admin.supabase.storage.from('scans').createSignedUrl(r.path, 3600, { download: downloadName(r.student_name, r.kind, r.path) }),
    ]);
    return { ...r, thumb: t.data?.signedUrl, view: v.data?.signedUrl, dl: d.data?.signedUrl };
  }));

  const base = `/admin/scans/${code}`;
  return (
    <>
      <p className="muted"><Link href="/admin/scans">학생별 사진</Link></p>
      <h1 className="page">{first?.student_name ?? code} <span className="muted">{[first?.school, first?.grade].filter(Boolean).join(' ')}</span></h1>
      <div className="filters">
        <Link href={base} className={!k ? 'on' : ''}>전체</Link>
        {Object.entries(KINDS).map(([key, name]) => (
          <Link key={key} href={`${base}?k=${key}`} className={k === key ? 'on' : ''}>{name}</Link>
        ))}
      </div>
      {error && <p className="error">불러오기 실패: {error.message}</p>}
      {items.length === 0 && !error && <p className="muted">사진이 없습니다.</p>}
      <div className="shots">
        {items.map((r) => (
          <figure key={r.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <a href={r.view} target="_blank" rel="noreferrer"><img src={r.thumb} alt={`${kindName(r.kind)} ${fmt(r.created_at)}`} loading="lazy" /></a>
            <figcaption>
              <span>{kindName(r.kind)} · {fmt(r.created_at)}</span>
              <span className="row" style={{ gap: 8 }}>
                <a href={r.dl}>저장</a>
                <form action={deleteScan}><input type="hidden" name="id" value={r.id} /><button>지우기</button></form>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
