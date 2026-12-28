import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { purgePapers } from '@/lib/papers';

export const dynamic = 'force-dynamic';

/** 매일 새벽(vercel.json) 2주 지난 풀이를 삭제. 기한이 지난 것만 지우므로 누가 불러도 달라지는 것이 없음 */
export async function GET() {
  try {
    await purgePapers(supabaseAdmin());
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('purge', e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
