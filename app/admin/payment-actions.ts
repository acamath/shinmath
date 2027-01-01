'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';

const text = (form: FormData, k: string, max: number) => String(form.get(k) ?? '').trim().slice(0, max) || null;

function refresh(form: FormData) {
  const inquiry = String(form.get('inquiry') ?? '');
  if (inquiry) revalidatePath(`/admin/inquiries/${inquiry}`);
  revalidatePath('/admin/cards');
}

/** 수업료 한 줄 저장. id가 없으면 새로 만듦 */
export async function savePayment(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const month = String(form.get('month') ?? '');
  const amount = String(form.get('amount') ?? '').replace(/\D/g, '');
  const paid = String(form.get('paid_on') ?? '');
  if (!/^\d{4}-\d{2}$/.test(month) || !amount) return;
  const row = {
    month: `${month}-01`, amount: Number(amount), account: text(form, 'account', 100),
    paid_on: /^\d{4}-\d{2}-\d{2}$/.test(paid) ? paid : null, note: text(form, 'note', 200), updated_at: new Date().toISOString(),
  };
  const id = String(form.get('id') ?? '');
  const { error } = id
    ? await admin.supabase.from('payments').update(row).eq('id', id)
    : await admin.supabase.from('payments').insert({ ...row, phone: String(form.get('phone')), student_name: String(form.get('name')) });
  if (error) throw new Error('수업료 기록을 저장하지 못했습니다.');
  refresh(form);
}

export async function deletePayment(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const { error } = await admin.supabase.from('payments').delete().eq('id', String(form.get('id')));
  if (error) throw new Error('수업료 기록을 지우지 못했습니다.');
  refresh(form);
}
