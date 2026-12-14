import 'server-only';
import { cookies, headers } from 'next/headers';
import { createHash, randomBytes } from 'crypto';
import { supabaseAdmin } from './supabase-admin';

const COOKIE = 'sm_student';
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export type Student = { id: string; name: string; grade: string };

export async function getStudent(): Promise<Student | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const db = supabaseAdmin();
  const { data } = await db
    .from('student_sessions')
    .select('expires_at, students!inner(id, name, grade, active)')
    .eq('token_hash', sha(token))
    .maybeSingle();
  if (!data || new Date(data.expires_at) < new Date()) return null;
  const s = data.students as unknown as Student & { active: boolean };
  if (!s.active) return null;
  return { id: s.id, name: s.name, grade: s.grade };
}

async function clientIp() {
  const h = await headers();
  return (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
}

/** 번호로 로그인. 같은 곳에서 10분에 10번 넘게 틀리면 잠시 막음 */
export async function loginWithPin(pin: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = supabaseAdmin();
  const ip = await clientIp();
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await db.from('login_failures').select('id', { count: 'exact', head: true }).eq('ip', ip).gte('at', since);
  if ((count ?? 0) >= 10) return { ok: false, error: '여러 번 틀려서 10분 동안 잠겼어요. 선생님께 물어보세요.' };
  if (!/^\d{6}$/.test(pin)) return { ok: false, error: '6자리 번호를 입력해 주세요.' };
  const { data: st } = await db.from('students').select('id, active').eq('pin', pin).maybeSingle();
  if (!st || !st.active) {
    await db.from('login_failures').insert({ ip });
    return { ok: false, error: '번호가 맞지 않아요. 다시 확인해 주세요.' };
  }
  const token = randomBytes(32).toString('base64url');
  await db.from('student_sessions').insert({ token_hash: sha(token), student_id: st.id });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 60 });
  return { ok: true };
}

export async function logoutStudent() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await supabaseAdmin().from('student_sessions').delete().eq('token_hash', sha(token));
  jar.delete(COOKIE);
}
