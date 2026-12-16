'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { STATUSES } from '@/lib/questions';

export async function updateInquiry(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/login');
  const id = String(form.get('id'));
  const status = String(form.get('status'));
  if (!(STATUSES as readonly string[]).includes(status)) return;
  await admin.supabase.from('inquiries').update({ status, memo: String(form.get('memo') ?? '').slice(0, 4000) || null }).eq('id', id);
  revalidatePath(`/admin/inquiries/${id}`);
  revalidatePath('/admin');
}

export async function deleteInquiry(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/login');
  await admin.supabase.from('inquiries').update({ deleted_at: new Date().toISOString() }).eq('id', String(form.get('id')));
  revalidatePath('/admin');
  redirect('/admin');
}

const pickIds = (form: FormData) => form.getAll('id').map(String).filter(Boolean).slice(0, 300);

/** 휴지통으로 (30일 보관) */
export async function deleteInquiries(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/login');
  const ids = pickIds(form);
  if (ids.length) await admin.supabase.from('inquiries').update({ deleted_at: new Date().toISOString() }).in('id', ids);
  revalidatePath('/admin', 'layout');
}

/** 휴지통에서 되살리기 */
export async function restoreInquiries(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/login');
  const ids = pickIds(form);
  if (ids.length) await admin.supabase.from('inquiries').update({ deleted_at: null }).in('id', ids);
  revalidatePath('/admin', 'layout');
}

/** 휴지통에서 바로 완전 삭제 */
export async function purgeInquiries(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/login');
  const ids = pickIds(form);
  if (ids.length) await admin.supabase.from('inquiries').delete().in('id', ids).not('deleted_at', 'is', null);
  revalidatePath('/admin', 'layout');
}
