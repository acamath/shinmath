import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export const BUCKET = 'papers';
export const KEEP_DAYS = 14; // 공개한 날부터 이 기간이 지나면 웹에서 삭제

export type Paper = { id: string; student_id: string; kind: string; book: string; scope: string; day: string; pages: number; expires_at: string };
export const PAPER_COLS = 'id, student_id, kind, book, scope, day, pages, expires_at';

/** "1월 15일 (금)" */
export const dayText = (day: string) =>
  new Date(day + 'T00:00:00Z').toLocaleDateString('ko-KR', { timeZone: 'UTC', month: 'long', day: 'numeric', weekday: 'short' });
export const paperTitle = (p: Pick<Paper, 'kind' | 'book' | 'scope'>) => [p.kind, p.book, p.scope].filter(Boolean).join(' · ');

/** 한 풀이의 그림을 모두 지움. keep 폴더는 남김 */
export async function removeFiles(db: SupabaseClient, id: string, keep?: string) {
  const { data: dirs, error } = await db.storage.from(BUCKET).list(id, { limit: 100 });
  if (error) throw error;
  for (const d of dirs ?? []) {
    if (d.name === keep) continue;
    const { data: files, error: e } = await db.storage.from(BUCKET).list(`${id}/${d.name}`, { limit: 1000 });
    if (e) throw e;
    if (!files?.length) continue;
    const { error: e2 } = await db.storage.from(BUCKET).remove(files.map((f) => `${id}/${d.name}/${f.name}`));
    if (e2) throw e2;
  }
}

export async function removeShare(db: SupabaseClient, id: string) {
  await removeFiles(db, id); // 그림을 먼저 지워야 주인 없는 그림이 안 남음
  const { error } = await db.from('paper_shares').delete().eq('id', id);
  if (error) throw error;
}

/** 2주 지난 풀이와, 올리다 만 지 하루 지난 것을 완전히 삭제 */
export async function purgePapers(db: SupabaseClient) {
  const yesterday = new Date(Date.now() - 86400000).toISOString();
  const [a, b] = await Promise.all([
    db.from('paper_shares').select('id').lte('expires_at', new Date().toISOString()).limit(200),
    db.from('paper_shares').select('id').is('upload', null).lte('created_at', yesterday).limit(200),
  ]);
  if (a.error || b.error) throw a.error ?? b.error;
  const ids = [...a.data, ...b.data].map((r) => r.id as string);
  for (const id of ids) await removeShare(db, id);
  return ids.length;
}
