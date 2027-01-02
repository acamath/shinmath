import { purgeFiles } from '@/lib/parent-page';

export const dynamic = 'force-dynamic';

/** 매일 새벽 3시(한국 시간) Vercel이 부름: 2주 지난 답안지 삭제. 기한이 지난 것만 지우므로 누가 불러도 해가 없음 */
export async function GET() {
  try { return Response.json({ deleted: await purgeFiles() }); }
  catch (e) { console.error('answers purge', e); return Response.json({ error: 'failed' }, { status: 500 }); }
}
