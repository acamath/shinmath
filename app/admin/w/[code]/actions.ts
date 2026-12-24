'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase-server';
import { isMark, type Mark } from './marks';

/** 문항별 O/X·못 풂(T 풀다 멈춤, B 빈칸)·스캔 없음(S) 저장 → 점수 계산 */
export async function saveScore(code: string, _prev: { ok?: boolean; error?: string }, form: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { error: '관리자 로그인이 필요합니다.' };
  const { data: w } = await admin.supabase.from('worksheets').select('total').eq('code', code).maybeSingle();
  if (!w) return { error: '문제지를 찾지 못했습니다.' };
  const results: Record<string, Mark> = {};
  for (let n = 1; n <= w.total; n++) {
    const v = form.get(`q${n}`);
    if (isMark(v)) results[String(n)] = v;
  }
  // 못 풂·스캔 없음만 있으면 아직 채점 전
  const graded = Object.values(results).some((v) => v === 'O' || v === 'X');
  const score = graded ? Object.values(results).filter((v) => v === 'O').length : null;
  const { error } = await admin.supabase.from('worksheets').update({
    results, score, scored_at: graded ? new Date().toISOString() : null, memo: String(form.get('memo') ?? '').slice(0, 2000) || null,
  }).eq('code', code);
  if (error) return { error: '저장하지 못했습니다: ' + error.message };
  revalidatePath(`/admin/w/${code}`); revalidatePath('/admin/w');
  return { ok: true };
}
