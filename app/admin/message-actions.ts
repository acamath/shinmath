'use server';
import { randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { IMAGE_NAME, MAX_IMAGES, MESSAGE_BUCKET, type Draft } from '@/lib/messages';

const LOGOUT = '로그인이 풀렸습니다. 글을 복사해 두고 다시 로그인해 주세요.';
const FAIL = '저장하지 못했습니다. 다시 눌러 주세요.';
function refresh(inquiryId?: string) {
  if (inquiryId) revalidatePath(`/admin/inquiries/${inquiryId}`);
  revalidatePath('/admin/cards');
}

/** 어느 문자에서도 쓰지 않는 그림만 지움 ('다시 쓰기'를 하면 같은 그림을 두 문자가 같이 씀) */
async function dropImages(db: SupabaseClient, names: string[]) {
  if (!names.length) return;
  const { data, error } = await db.from('messages').select('images').overlaps('images', names);
  if (error) return;
  const used = new Set(data.flatMap((m) => m.images as string[]));
  const gone = names.filter((n) => !used.has(n));
  if (gone.length) await supabaseAdmin().storage.from(MESSAGE_BUCKET).remove(gone);
}

/** 쓰는 중인 글을 저장. sent면 보낸 문자로 옮기고 칸을 비움. 실패해도 쓰던 글이 남게 이유만 돌려줌 */
export async function saveMessage(phone: string, name: string, draft: Draft, sent: boolean, inquiryId?: string): Promise<string | null> {
  const admin = await requireAdmin();
  if (!admin) return LOGOUT;
  const db = admin.supabase;
  const images = draft.images.filter((n) => IMAGE_NAME.test(n)).slice(0, MAX_IMAGES);
  const body = draft.body.slice(0, 4000);
  const mine = () => db.from('messages').select('id, images').eq('phone', phone).eq('student_name', name).is('sent_at', null).maybeSingle();
  const { data: cur, error: readError } = await mine();
  if (readError) return FAIL;
  const now = new Date().toISOString();
  const row = { body, images, updated_at: now, sent_at: sent ? now : null };
  const empty = !body.trim() && !images.length;
  if (empty && sent) return null;
  const { error } = empty
    ? await db.from('messages').delete().eq('phone', phone).eq('student_name', name).is('sent_at', null)
    : cur
      ? await db.from('messages').update(row).eq('id', cur.id)
      : await db.from('messages').insert({ ...row, phone, student_name: name });
  if (error) return FAIL;
  await dropImages(db, ((cur?.images ?? []) as string[]).filter((n) => !images.includes(n)));
  refresh(inquiryId);
  return null;
}

export async function deleteMessage(id: string, inquiryId?: string): Promise<string | null> {
  const admin = await requireAdmin();
  if (!admin) return LOGOUT;
  const { data, error } = await admin.supabase.from('messages').delete().eq('id', id).not('sent_at', 'is', null).select('images');
  if (error) return '지우지 못했습니다. 다시 눌러 주세요.';
  await dropImages(admin.supabase, data.flatMap((m) => m.images as string[]));
  refresh(inquiryId);
  return null;
}

/** 그림 올릴 주소 받기 */
export async function startImage(): Promise<{ url: string; name: string } | { error: string }> {
  if (!(await requireAdmin())) return { error: LOGOUT };
  const name = `${randomUUID()}.jpg`;
  const { data, error } = await supabaseAdmin().storage.from(MESSAGE_BUCKET).createSignedUploadUrl(name);
  return error ? { error: '그림을 올리지 못했습니다. 다시 해 주세요.' } : { url: data.signedUrl, name };
}
