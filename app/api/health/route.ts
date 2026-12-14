import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

/** 설정 점검용: 비밀값은 내보내지 않고 연결 여부만 알려 줌 */
export async function GET() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const out: Record<string, unknown> = { serviceKey: key ? `있음(${key.slice(0, 9)}…, ${key.length}자)` : '없음' };
  if (key) {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
    for (const t of ['students', 'problems', 'login_failures', 'student_sessions']) {
      const { count, error } = await db.from(t).select('*', { count: 'exact', head: true });
      out[t] = error ? `오류: ${error.message}` : count;
    }
  }
  return Response.json(out);
}
