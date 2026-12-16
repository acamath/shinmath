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
  await admin.supabase.from('inquiries').delete().eq('id', String(form.get('id')));
  revalidatePath('/admin');
  redirect('/admin');
}

export async function deleteInquiries(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/login');
  const ids = form.getAll('id').map(String).filter(Boolean).slice(0, 300);
  if (ids.length) await admin.supabase.from('inquiries').delete().in('id', ids);
  revalidatePath('/admin');
}
