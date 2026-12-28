import 'server-only';
import { getChildren } from '@/lib/parent-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { requireAdmin } from '@/lib/supabase-server';
import { PAPER_COLS, type Paper } from '@/lib/papers';

/** 지금 볼 수 있는 풀이인지: 기한이 남았고, 내 아이 것이거나 원장님일 때만 */
export async function findPaper(id: string): Promise<(Paper & { upload: string }) | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data } = await supabaseAdmin().from('paper_shares').select(`${PAPER_COLS}, upload`)
    .eq('id', id).not('upload', 'is', null).gt('expires_at', new Date().toISOString()).maybeSingle();
  if (!data) return null;
  const kids = await getChildren();
  if (kids?.some((k) => k.id === data.student_id) || (await requireAdmin())) return data as Paper & { upload: string };
  return null;
}
