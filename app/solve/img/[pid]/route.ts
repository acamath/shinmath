import { NextResponse } from 'next/server';
import { getStudent } from '@/lib/student-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { requireAdmin } from '@/lib/supabase-server';

/** 문항 이미지: 로그인한 학생(자기 숙제 문제만)과 원장님만. 잠깐 쓰는 서명 링크로 넘김 */
export async function GET(req: Request, { params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  const kind = new URL(req.url).searchParams.get('k') === 'a' ? 'a' : 'q';
  const db = supabaseAdmin();
  const { data: p } = await db.from('problems').select('id, mode, q_path, a_path').eq('id', pid).maybeSingle();
  if (!p) return new NextResponse('없음', { status: 404 });

  let ok = !!(await requireAdmin());
  if (!ok) {
    const st = await getStudent();
    if (!st) return new NextResponse('로그인 필요', { status: 401 });
    const { data: ses } = await db.from('solve_sessions').select('id').eq('student_id', st.id).contains('problem_ids', [pid]).limit(1);
    ok = !!ses?.length;
    if (ok && kind === 'a' && p.mode !== 'self') {
      const { data: at } = await db.from('attempts').select('id').eq('student_id', st.id).eq('problem_id', pid).limit(1);
      ok = !!at?.length;
    }
  }
  if (!ok) return new NextResponse('볼 수 없는 문제', { status: 403 });
  const { data } = await db.storage.from('problems').createSignedUrl(kind === 'a' ? p.a_path : p.q_path, 120);
  if (!data) return new NextResponse('이미지 없음', { status: 404 });
  return NextResponse.redirect(data.signedUrl, { headers: { 'cache-control': 'private, no-store' } });
}
