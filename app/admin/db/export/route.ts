import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase-server';
import { problemLabel, type Problem } from '@/lib/grade';

/** 수정필요로 체크한 문제 목록 (Claude가 고칠 때 읽음) */
export async function GET() {
  const a = await requireAdmin();
  if (!a) return NextResponse.json({ error: '로그인 필요' }, { status: 401 });
  const { data, error } = await a.supabase.from('problems')
    .select('id, grade, term, book, unit, kind, round, no, mode, answer, review, review_note, reviewed_at')
    .eq('review', 'fix').order('id').limit(5000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json((data ?? []).map((p) => ({ id: p.id, label: problemLabel(p as unknown as Problem), mode: p.mode, answer: p.answer, note: p.review_note, at: p.reviewed_at })));
}
