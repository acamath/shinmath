import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { findAdmin, lockedMinutes, recordResult } from '@/lib/admin-code-login';
import { ensureStudent, renewPins, sha } from '@/lib/parent-auth';
import { BUCKET, KEEP_DAYS, purgePapers, removeFiles, removeShare } from '@/lib/papers';

// 원장님 PC의 '신수학 풀이' 프로그램이 부르는 곳
export const dynamic = 'force-dynamic';

class Bad extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
type Body = Record<string, unknown>;
const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const uuid = (v: unknown) => { const s = String(v ?? ''); if (!UUID.test(s)) throw new Bad('번호가 잘못되었어요.'); return s; };
function student(v: unknown) {
  const s = (v ?? {}) as Body;
  const r = { code: text(s.code, 10), name: text(s.name, 30), grade: text(s.grade, 20) };
  if (!/^\d{6,10}$/.test(r.code) || !r.name) throw new Bad('학생 정보가 잘못되었어요.');
  return r;
}

/** Authenticator 앱 숫자를 확인하고 이 PC에만 쓰는 연결 열쇠를 만들어 줌 */
async function login(body: Body) {
  const code = text(body.code, 10).replace(/\D/g, '');
  if (code.length !== 6) throw new Bad('6자리 숫자를 입력해 주세요.');
  const admin = await findAdmin();
  if (!admin?.factorId) throw new Bad('Authenticator 앱이 아직 등록되지 않았어요.');
  const wait = lockedMinutes((admin.user.app_metadata ?? {}) as { locked_until?: string });
  if (wait) throw new Bad(`여러 번 틀려서 잠겼어요. ${wait}분 뒤에 다시 해 주세요.`);
  const { data: link, error } = await admin.db.auth.admin.generateLink({ type: 'magiclink', email: admin.user.email! });
  if (error || !link.properties?.hashed_token) throw new Bad('로그인을 준비하지 못했어요. 잠시 후 다시 해 주세요.');
  const user = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const otp = await user.auth.verifyOtp({ type: 'magiclink', token_hash: link.properties.hashed_token });
  if (otp.error) throw new Bad('로그인을 준비하지 못했어요. 잠시 후 다시 해 주세요.');
  const mfa = await user.auth.mfa.challengeAndVerify({ factorId: admin.factorId, code });
  await user.auth.signOut({ scope: 'local' }); // 확인용으로만 쓴 로그인이라 바로 닫음(다른 기기 로그인은 그대로)
  const r = await recordResult(admin, !mfa.error);
  if (mfa.error) throw new Bad(r.locked ? '여러 번 틀려서 15분 동안 잠겼어요.' : '숫자가 틀렸어요.');
  const token = randomBytes(32).toString('base64url');
  const ins = await admin.db.from('pc_tokens').insert({ token_hash: sha(token) });
  if (ins.error) throw ins.error;
  return { token };
}

async function checkToken(req: Request, db: SupabaseClient) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '');
  if (!token) throw new Bad('연결이 필요해요.', 401);
  const { data, error } = await db.from('pc_tokens').update({ last_used_at: new Date().toISOString() }).eq('token_hash', sha(token)).select('token_hash');
  if (error) throw error;
  if (!data.length) throw new Bad('연결이 필요해요.', 401);
}

/** 올리기 1단계: 내용을 적어 두고 쪽마다 올릴 주소를 줌 */
async function share(db: SupabaseClient, body: Body) {
  const id = uuid(body.id);
  const st = student(body.student);
  const pages = Number(body.pages);
  const day = text(body.day, 10);
  if (!Number.isInteger(pages) || pages < 1 || pages > 60) throw new Bad('한 번에 60쪽까지 올릴 수 있어요.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) throw new Bad('날짜가 잘못되었어요.');
  await purgePapers(db);
  const { id: student_id, pin } = await ensureStudent(db, st);
  const upload = randomBytes(8).toString('hex');
  const pending = { upload, pages, student_id, day, kind: text(body.kind, 20), book: text(body.book, 60), scope: text(body.scope, 60) };
  const { data: old, error: e0 } = await db.from('paper_shares').select('id').eq('id', id).maybeSingle();
  if (e0) throw e0;
  const { error } = old
    ? await db.from('paper_shares').update({ pending }).eq('id', id)
    : await db.from('paper_shares').insert({ id, student_id, day, pending });
  if (error) throw error;
  const uploads = await Promise.all(Array.from({ length: pages }, async (_, i) => {
    const r = await db.storage.from(BUCKET).createSignedUploadUrl(`${id}/${upload}/${i + 1}.jpg`);
    if (r.error) throw r.error;
    return r.data.signedUrl;
  }));
  return { upload, uploads, pin };
}

/** 올리기 2단계: 그림이 다 올라왔는지 확인하고 공개. 이날부터 2주 */
async function publish(db: SupabaseClient, body: Body) {
  const id = uuid(body.id);
  const { data: row, error } = await db.from('paper_shares').select('pending').eq('id', id).maybeSingle();
  if (error) throw error;
  const p = row?.pending as { upload: string; pages: number; student_id: string; day: string; kind: string; book: string; scope: string } | null;
  if (!p || p.upload !== body.upload) throw new Bad('다시 체크해 주세요.');
  const { data: files, error: e1 } = await db.storage.from(BUCKET).list(`${id}/${p.upload}`, { limit: 100 });
  if (e1) throw e1;
  if (files.length !== p.pages) throw new Bad('그림이 다 올라가지 않았어요. 다시 체크해 주세요.');
  const expires_at = new Date(Date.now() + KEEP_DAYS * 86400000).toISOString();
  const { error: e2 } = await db.from('paper_shares')
    .update({ ...p, pending: null, published_at: new Date().toISOString(), expires_at }).eq('id', id);
  if (e2) throw e2;
  await removeFiles(db, id, p.upload); // 고쳐서 다시 올린 경우 전 그림 삭제
  return { expires_at };
}

/** 학부모 번호 받기. renew 면 고른 학생들(형제)에게 새 번호 하나 */
async function pins(db: SupabaseClient, body: Body) {
  const list = (Array.isArray(body.students) ? body.students : []).slice(0, 200).map(student);
  if (!list.length) throw new Bad('학생을 골라 주세요.');
  if (body.renew && list.length > 4) throw new Bad('새 번호는 형제끼리만, 4명까지 고를 수 있어요.');
  const out: { code: string; id: string; pin: string }[] = [];
  for (const s of list) out.push({ code: s.code, ...(await ensureStudent(db, s)) });
  if (body.renew) {
    const pin = await renewPins(db, out.map((x) => x.id));
    out.forEach((x) => { x.pin = pin; });
  }
  return { pins: out.map(({ code, pin }) => ({ code, pin })) };
}

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  try {
    const body = (await req.json().catch(() => ({}))) as Body;
    if (action === 'login') return NextResponse.json(await login(body));
    const db = supabaseAdmin();
    await checkToken(req, db);
    if (action === 'share') return NextResponse.json(await share(db, body));
    if (action === 'publish') return NextResponse.json(await publish(db, body));
    if (action === 'unshare') { await removeShare(db, uuid(body.id)); return NextResponse.json({ ok: true }); }
    if (action === 'pins') return NextResponse.json(await pins(db, body));
    return NextResponse.json({ error: '없는 기능이에요.' }, { status: 404 });
  } catch (e) {
    if (e instanceof Bad) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('pc api', action, e);
    return NextResponse.json({ error: '웹사이트에서 처리하지 못했어요. 잠시 후 다시 해 주세요.' }, { status: 500 });
  }
}
