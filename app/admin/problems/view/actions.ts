'use server';
import { requireAdmin } from '@/lib/supabase-server';
import { grade, type Given, type Problem } from '@/lib/grade';

/** 원장님 미리보기 채점 (기록 안 남김) */
export async function previewGrade(pid: string, given: Given) {
  const a = await requireAdmin();
  if (!a) return { error: '로그인 필요' } as const;
  const { data: p } = await a.supabase.from('problems').select('id, mode, blanks, match, choice, ratio, answer').eq('id', pid).single();
  if (!p) return { error: '문항 없음' } as const;
  return grade(p as Problem, given);
}
