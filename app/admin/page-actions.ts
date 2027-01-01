'use server';
import { randomInt, randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { BUCKET, PART, keepUntil } from '@/lib/student-page';

const TYPES: Record<string, string> = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };
function refresh(inquiryId?: string) {
  if (inquiryId) revalidatePath(`/admin/inquiries/${inquiryId}`);
  revalidatePath('/admin/cards');
}

/** 한 줄을 학부모에게 보이기/숨기기. 실패하면 이유를 돌려줌 */
export async function setShare(phone: string, name: string, part: string, line: string, on: boolean, inquiryId?: string): Promise<string | null> {
  const admin = await requireAdmin();
  if (!admin) return '로그인이 풀렸습니다. 다시 로그인해 주세요.';
  if (!PART.test(part) || !line) return '저장하지 못했습니다.';
  const t = admin.supabase.from('student_shares');
  const { error } = on
    ? await t.upsert({ phone, student_name: name, part, line })
    : await t.delete().eq('phone', phone).eq('student_name', name).eq('part', part).eq('line', line);
  if (error) return '저장하지 못했습니다. 다시 눌러 주세요.';
  // 답안지는 체크한 날부터 2주
  if (on && part.startsWith('file:')) await admin.supabase.from('student_records').update({ file_expires_at: keepUntil() }).eq('id', part.slice(5)).eq('file', line);
  refresh(inquiryId);
  return null;
}

export async function saveRecord(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const day = String(form.get('day') ?? '');
  const lines = [...new Set(String(form.get('lines') ?? '').slice(0, 4000).split(/\r?\n/).map((s) => s.trim()).filter(Boolean))];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
  const id = String(form.get('id') ?? '');
  if (!id && !lines.length) return;
  const { error } = id
    ? await admin.supabase.from('student_records').update({ day, lines }).eq('id', id)
    : await admin.supabase.from('student_records').insert({ phone: String(form.get('phone')), student_name: String(form.get('name')), day, lines });
  if (error) throw new Error('수업 기록을 저장하지 못했습니다.');
  refresh(String(form.get('inquiry') ?? ''));
}

export async function deleteRecord(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const id = String(form.get('id'));
  const { data } = await admin.supabase.from('student_records').select('file').eq('id', id).maybeSingle();
  if (data?.file) {
    const { error } = await supabaseAdmin().storage.from(BUCKET).remove([data.file]);
    if (error) throw new Error('답안지를 지우지 못했습니다.');
  }
  await admin.supabase.from('student_shares').delete().in('part', [`rec:${id}`, `file:${id}`]);
  const { error } = await admin.supabase.from('student_records').delete().eq('id', id);
  if (error) throw new Error('수업 기록을 지우지 못했습니다.');
  refresh(String(form.get('inquiry') ?? ''));
}

/** 답안지 올리기 1단계: 올릴 주소 받기 */
export async function startUpload(id: string, type: string): Promise<{ url: string; path: string } | { error: string }> {
  if (!(await requireAdmin())) return { error: '로그인이 풀렸습니다. 다시 로그인해 주세요.' };
  if (!/^[0-9a-f-]{36}$/.test(id) || !TYPES[type]) return { error: 'PDF나 사진 파일만 올릴 수 있습니다.' };
  const path = `${id}/${randomUUID()}.${TYPES[type]}`;
  const { data, error } = await supabaseAdmin().storage.from(BUCKET).createSignedUploadUrl(path);
  return error ? { error: '올리지 못했습니다. 다시 해 주세요.' } : { url: data.signedUrl, path };
}

/** 2단계: 다 올라왔는지 확인하고 기록에 붙임. 새 답안지는 체크가 꺼진 채로 들어감 */
export async function finishUpload(id: string, path: string, inquiryId?: string): Promise<string | null> {
  if (!(await requireAdmin())) return '로그인이 풀렸습니다. 다시 로그인해 주세요.';
  const fail = '올리지 못했습니다. 다시 해 주세요.';
  if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(pdf|jpg|png)$/.test(path) || !path.startsWith(`${id}/`)) return fail;
  const db = supabaseAdmin();
  const { data: files } = await db.storage.from(BUCKET).list(id);
  if (!files?.some((f) => `${id}/${f.name}` === path)) return fail;
  const { data, error } = await db.from('student_records').update({ file: path, file_expires_at: keepUntil() }).eq('id', id).select('id');
  if (error || !data.length) return fail;
  const old = files.map((f) => `${id}/${f.name}`).filter((p) => p !== path);
  if (old.length) await db.storage.from(BUCKET).remove(old);
  refresh(inquiryId);
  return null;
}

/** 학부모 번호 만들기. 전에 쓰던 번호와 로그인은 바로 끊김 */
export async function renewCode(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const phone = String(form.get('phone'));
  await admin.supabase.from('parent_codes').delete().eq('phone', phone);
  for (let k = 0; k < 10; k++) {
    const { error } = await admin.supabase.from('parent_codes').insert({ phone, code: String(randomInt(100000, 1000000)) });
    if (!error) return refresh(String(form.get('inquiry') ?? ''));
    if (error.code !== '23505') break;
  }
  throw new Error('번호를 만들지 못했습니다.');
}
