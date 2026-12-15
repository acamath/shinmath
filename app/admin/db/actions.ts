'use server';
import { requireAdmin } from '@/lib/supabase-server';

/** 검수 표시: ok(괜찮음) / fix(수정필요) / null(지우기) */
export async function setReview(id: string, review: 'ok' | 'fix' | null, note: string) {
  const a = await requireAdmin();
  if (!a) return { error: '로그인 필요' };
  const { error } = await a.supabase.from('problems')
    .update({ review, review_note: note.trim() || null, reviewed_at: review ? new Date().toISOString() : null })
    .eq('id', id);
  return error ? { error: error.message } : { ok: true };
}
