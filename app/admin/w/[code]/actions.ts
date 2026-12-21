'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase-server';

/** 문항별 O/X 저장 → 점수 계산 */
export async function saveScore(code: string, _prev: { ok?: boolean; error?: string }, form: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { error: '관리자 로그인이 필요합니다.' };
  const { data: w } = await admin.supabase.from('worksheets').select('total').eq('code', code).maybeSingle();
  if (!w) return { error: '문제지를 찾지 못했습니다.' };
  const results: Record<string, 'O' | 'X'> = {};
  for (let n = 1; n <= w.total; n++) {
    const v = form.get(`q${n}`);
    if (v === 'O' || v === 'X') results[String(n)] = v;
  }
  const score = Object.values(results).filter((v) => v === 'O').length;
  const { error } = await admin.supabase.from('worksheets').update({
    results, score, scored_at: new Date().toISOString(), memo: String(form.get('memo') ?? '').slice(0, 2000) || null,
  }).eq('code', code);
  if (error) return { error: '저장하지 못했습니다: ' + error.message };
  revalidatePath(`/admin/w/${code}`); revalidatePath('/admin/w');
  return { ok: true };
}
