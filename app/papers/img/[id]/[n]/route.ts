import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { BUCKET } from '@/lib/papers';
import { findPaper } from '../../../access';

/** 풀이 그림 한 쪽: 볼 수 있는 사람에게만 2분짜리 링크로 넘김 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const p = await findPaper(id);
  const no = Number(n);
  if (!p || !Number.isInteger(no) || no < 1 || no > p.pages) return new NextResponse('볼 수 없는 풀이입니다.', { status: 404 });
  const { data } = await supabaseAdmin().storage.from(BUCKET).createSignedUrl(`${id}/${p.upload}/${no}.jpg`, 120);
  if (!data) return new NextResponse('그림이 없습니다.', { status: 404 });
  return NextResponse.redirect(data.signedUrl, { headers: { 'cache-control': 'private, no-store' } });
}
