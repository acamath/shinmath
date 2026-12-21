import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase-server';
import ScoreForm, { type Item } from './score-form';

export const dynamic = 'force-dynamic';

/** 문제지 QR을 찍으면 열리는 채점 화면 */
export default async function Worksheet({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const admin = (await requireAdmin())!;
  const { data: w } = await admin.supabase.from('worksheets').select('*').eq('code', code).maybeSingle();
  if (!w) return <p className="error">문제지 {code}를 찾지 못했습니다. <Link href="/admin/w">목록</Link></p>;
  // 날짜는 문제지에 적지 않고, QR을 처음 찍은 날을 수업 날짜로 저장
  if (!w.scanned_at) {
    w.scanned_at = new Date().toISOString();
    await admin.supabase.from('worksheets').update({ scanned_at: w.scanned_at }).eq('code', code).is('scanned_at', null);
  }
  const day = new Date(w.scanned_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
  return (
    <>
      <h1 className="page">{w.student_name} <span className="muted">{w.grade} · {w.code}</span></h1>
      <p className="muted">{day} · {w.title}{w.scored_at ? ` · 마지막 채점 ${new Date(w.scored_at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}` : ''}</p>
      <ScoreForm code={w.code} items={w.items as Item[]} results={(w.results ?? {}) as Record<string, string>} memo={w.memo ?? ''} />
      <p style={{ marginTop: 20 }}><Link href="/admin/w">← 수업자료 목록</Link></p>
    </>
  );
}
