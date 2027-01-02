import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { openFile } from '@/lib/parent-page';
import { BUCKET } from '@/lib/student-page';

/** 답안지 파일: 볼 수 있는 사람에게만 2분짜리 링크로 넘김 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const f = await openFile((await params).id);
  const { data } = f ? await supabaseAdmin().storage.from(BUCKET).createSignedUrl(f.file, 120) : { data: null };
  if (!data) return new NextResponse('볼 수 없는 답안지입니다.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  return NextResponse.redirect(data.signedUrl, { headers: { 'cache-control': 'private, no-store' } });
}
