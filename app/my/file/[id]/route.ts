import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { sharedFile } from '@/lib/parent-page';
import { BUCKET } from '@/lib/student-page';

/** 답안지: 체크한 것은 그 학부모에게, 원장님에게는 모두. 2분짜리 링크로 넘김 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const none = () => new NextResponse('볼 수 없는 답안지입니다.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  if (!/^[0-9a-f-]{36}$/.test(id)) return none();
  let file: string | null = null;
  const admin = await requireAdmin();
  if (admin) file = (await admin.supabase.from('student_records').select('file').eq('id', id).maybeSingle()).data?.file ?? null;
  else file = await sharedFile(id);
  if (!file) return none();
  const { data } = await supabaseAdmin().storage.from(BUCKET).createSignedUrl(file, 120);
  return data ? NextResponse.redirect(data.signedUrl, { headers: { 'cache-control': 'private, no-store' } }) : none();
}
