import 'server-only';
import { cookies, headers } from 'next/headers';
import { createHash, randomBytes, randomInt } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from './supabase-admin';

const COOKIE = 'sm_parent';
const DAYS = 30;
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export type Child = { id: string; name: string; grade: string };

/** 로그인한 학부모의 아이들(형제는 번호가 같으면 함께). 로그인 전이면 null */
export async function getChildren(): Promise<Child[] | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const db = supabaseAdmin();
  const { data: s } = await db.from('parent_sessions').select('parent_pin, expires_at').eq('token_hash', sha(token)).maybeSingle();
  if (!s || new Date(s.expires_at) < new Date()) return null;
  const { data } = await db.from('students').select('id, name, grade').eq('parent_pin', s.parent_pin).eq('active', true).order('name');
  return data?.length ? data : null;
}

/** 학부모 번호로 로그인. 같은 곳에서 10분에 5번, 하루 20번 넘게 틀리면 막음 */
export async function loginParent(pin: string): Promise<string | null> {
  if (!/^\d{6}$/.test(pin)) return '6자리 번호를 입력해 주세요.';
  const db = supabaseAdmin();
  const ip = 'parent:' + (((await headers()).get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown');
  const fails = async (ms: number) => {
    const { count, error } = await db.from('login_failures').select('id', { count: 'exact', head: true })
      .eq('ip', ip).gte('at', new Date(Date.now() - ms).toISOString());
    if (error) throw error;
    return count ?? 0;
  };
  const [short, day] = await Promise.all([fails(10 * 60000), fails(86400000)]);
  if (short >= 5 || day >= 20) return '여러 번 틀려서 잠시 잠겼습니다. 나중에 다시 해 주세요.';
  const { data } = await db.from('students').select('id').eq('parent_pin', pin).eq('active', true).limit(1);
  if (!data?.length) {
    await db.from('login_failures').insert({ ip });
    return '번호가 맞지 않습니다.';
  }
  const token = randomBytes(32).toString('base64url');
  const { error } = await db.from('parent_sessions').insert({
    token_hash: sha(token), parent_pin: pin, expires_at: new Date(Date.now() + DAYS * 86400000).toISOString(),
  });
  if (error) return '잠시 후 다시 해 주세요.';
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: DAYS * 86400 });
  return null;
}

export async function logoutParent() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await supabaseAdmin().from('parent_sessions').delete().eq('token_hash', sha(token));
  jar.delete(COOKIE);
}

async function unusedPin(db: SupabaseClient, col: 'pin' | 'parent_pin') {
  for (let k = 0; k < 20; k++) {
    const pin = String(randomInt(100000, 1000000));
    const { data, error } = await db.from('students').select('id').eq(col, pin).limit(1);
    if (error) throw error;
    if (!data.length) return pin;
  }
  throw new Error('번호 만들기 실패');
}

type Info = { code: string; name: string; grade: string };

/** PC 명단의 학생을 웹 학생 표에서 찾거나(없으면 만들고) 학부모 번호까지 갖춰 돌려줌 */
export async function ensureStudent(db: SupabaseClient, s: Info): Promise<{ id: string; pin: string }> {
  const cols = 'id, name, grade, parent_pin';
  let { data: row, error } = await db.from('students').select(cols).eq('code', s.code).maybeSingle();
  if (error) throw error;
  if (!row) {
    // 관리자 화면에서 먼저 등록한 학생이면(이름·학년이 같고 하나뿐) 그 학생에 고유번호를 붙임
    const { data: same } = await db.from('students').select(cols).is('code', null).eq('name', s.name).eq('grade', s.grade);
    if (same?.length === 1) row = same[0];
  }
  if (!row) {
    const ins = await db.from('students')
      .insert({ code: s.code, name: s.name, grade: s.grade, pin: await unusedPin(db, 'pin'), parent_pin: await unusedPin(db, 'parent_pin') })
      .select(cols).single();
    if (ins.error) throw ins.error;
    return { id: ins.data.id, pin: ins.data.parent_pin! };
  }
  const pin = row.parent_pin ?? (await unusedPin(db, 'parent_pin'));
  const upd = await db.from('students').update({ code: s.code, name: s.name, grade: s.grade, parent_pin: pin }).eq('id', row.id);
  if (upd.error) throw upd.error;
  return { id: row.id, pin };
}

/** 고른 학생들에게 새 학부모 번호 하나를 같이 줌 (형제). 전 번호로는 더 못 들어옴 */
export async function renewPins(db: SupabaseClient, ids: string[]) {
  const pin = await unusedPin(db, 'parent_pin');
  const { error } = await db.from('students').update({ parent_pin: pin }).in('id', ids);
  if (error) throw error;
  return pin;
}
