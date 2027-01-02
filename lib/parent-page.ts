import 'server-only';
import { cookies, headers } from 'next/headers';
import { createHash, randomBytes } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from './supabase-admin';
import { loadClassRecords } from './class-record';
import { requireAdmin } from './supabase-server';
import { BUCKET, CARD_COLS, RECORD_COLS, canOpen, fileLive, loadExtras, sharedView, type SharedView, type StudentCard, type StudentRecord } from './student-page';

const COOKIE = 'sm_parent';
const DAYS = 30;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
type CardRow = StudentCard & { student_name: string; grade: string | null };
export type Child = { name: string; view: SharedView };

/** 이 연락처의 아이들 가운데 열 수 있는 아이만 */
async function cardsOf(db: SupabaseClient, phone: string): Promise<CardRow[]> {
  const { data, error } = await db.from('student_cards').select(`student_name, grade, ${CARD_COLS}`).eq('phone', phone).order('student_name');
  if (error) throw error;
  return (data as unknown as CardRow[]).filter((c) => canOpen({ phone, name: c.student_name, grade: c.grade }));
}

/** 체크한 내용만 골라 담음. 학부모 화면과 원장님 미리보기가 같이 씀 */
export async function sharedOf(db: SupabaseClient, phone: string, cards: CardRow[]): Promise<Child[]> {
  const [extras, records] = await Promise.all([loadExtras(db, phone), loadClassRecords(db)]);
  if (!extras) throw new Error('개인 페이지를 불러오지 못했습니다.');
  return cards.map((c) => {
    const e = extras(phone, c.student_name);
    return { name: c.student_name, view: sharedView(c, records?.(phone, c.student_name).regular, e.records, e.shares) };
  });
}

/** 로그인한 학부모의 연락처. 번호가 바뀌었거나 기한이 지나면 null */
export async function parentPhone(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const db = supabaseAdmin();
  const { data: s } = await db.from('parent_page_sessions').select('code, expires_at').eq('token_hash', sha(token)).maybeSingle();
  if (!s || Date.parse(s.expires_at) < Date.now()) return null;
  const { data: c } = await db.from('parent_codes').select('phone').eq('code', s.code).maybeSingle();
  return c?.phone ?? null;
}

export async function loadChildren(): Promise<Child[] | null> {
  const phone = await parentPhone();
  if (!phone) return null;
  const db = supabaseAdmin();
  const cards = await cardsOf(db, phone);
  return cards.length ? sharedOf(db, phone, cards) : null;
}

/** 학부모 번호로 들어가기. 같은 곳에서 10분에 5번, 하루 20번 틀리면 막음. 틀리면 이유를 돌려줌 */
export async function loginParent(code: string): Promise<string | null> {
  if (!/^\d{6}$/.test(code)) return '번호 6자리를 입력해 주세요.';
  const db = supabaseAdmin();
  const ip = `parent:${((await headers()).get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'}`;
  const fails = async (ms: number) => {
    const { count, error } = await db.from('login_failures').select('id', { count: 'exact', head: true }).eq('ip', ip).gte('at', new Date(Date.now() - ms).toISOString());
    if (error) throw error;
    return count ?? 0;
  };
  const [short, day] = await Promise.all([fails(10 * 60000), fails(86400000)]);
  if (short >= 5 || day >= 20) return '여러 번 틀려서 잠시 잠겼습니다. 나중에 다시 해 주세요.';
  const { data: row, error: e0 } = await db.from('parent_codes').select('phone').eq('code', code).maybeSingle();
  if (e0) return '잠시 후 다시 해 주세요.';
  if (!row || !(await cardsOf(db, row.phone)).length) {
    await db.from('login_failures').insert({ ip });
    return '번호가 맞지 않습니다.';
  }
  const token = randomBytes(32).toString('base64url');
  const { error } = await db.from('parent_page_sessions').insert({ token_hash: sha(token), code, expires_at: new Date(Date.now() + DAYS * 86400000).toISOString() });
  if (error) return '잠시 후 다시 해 주세요.';
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: DAYS * 86400 });
  return null;
}

export async function logoutParent() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await supabaseAdmin().from('parent_page_sessions').delete().eq('token_hash', sha(token));
  jar.delete(COOKIE);
}

export type OpenFile = { file: string; day: string; name: string; admin: boolean };
/** 지금 이 사람이 볼 수 있는 답안지. 원장님은 모두, 학부모는 자기 아이 것 가운데 체크한 것만. 기한이 지나면 null */
export async function openFile(id: string): Promise<OpenFile | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const admin = await requireAdmin();
  if (admin) {
    const { data } = await admin.supabase.from('student_records').select(RECORD_COLS).eq('id', id).maybeSingle();
    const r = data as StudentRecord | null;
    return r && fileLive(r) ? { file: r.file!, day: r.day, name: r.student_name, admin: true } : null;
  }
  const phone = await parentPhone();
  if (!phone) return null;
  const db = supabaseAdmin();
  const [cards, extras] = await Promise.all([cardsOf(db, phone), loadExtras(db, phone)]);
  if (!extras) return null;
  for (const c of cards) {
    const { records, shares } = extras(phone, c.student_name);
    const r = records.find((x) => x.id === id);
    if (r && sharedView(c, undefined, [r], shares).records.some((x) => x.file)) return { file: r.file!, day: r.day, name: c.student_name, admin: false };
  }
  return null;
}

/** 2주 지난 답안지를 웹에서 지움 (원본은 원장님 PC에 있음). 답안지만 있던 기록은 기록도 지움 */
export async function purgeFiles() {
  const db = supabaseAdmin();
  const { data, error } = await db.from('student_records').select('id, file, lines').not('file', 'is', null).lte('file_expires_at', new Date().toISOString()).limit(500);
  if (error) throw error;
  let n = 0;
  for (const r of data) {
    const { error: e } = await db.storage.from(BUCKET).remove([r.file as string]);
    if (e) { console.error('answers purge', r.id, e); continue; }
    n++;
    await db.from('student_shares').delete().eq('part', `file:${r.id}`);
    if (r.lines.length) await db.from('student_records').update({ file: null, file_expires_at: null }).eq('id', r.id).eq('file', r.file);
    else await db.from('student_records').delete().eq('id', r.id).eq('file', r.file);
  }
  return n;
}
