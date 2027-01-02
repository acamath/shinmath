import { requireAdmin } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { IMAGE_NAME, MESSAGE_BUCKET } from '@/lib/messages';

/** 문자에 넣은 그림 (원장님만) */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!IMAGE_NAME.test(name) || !(await requireAdmin())) return new Response(null, { status: 404 });
  const { data } = await supabaseAdmin().storage.from(MESSAGE_BUCKET).download(name);
  return data
    ? new Response(data, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400' } })
    : new Response(null, { status: 404 });
}
