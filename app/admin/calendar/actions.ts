'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import { LENGTHS, SLOT_END, SLOT_START, toMin } from '@/lib/bookings';

export async function addBooking(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const day = String(form.get('day') ?? '');
  const time = String(form.get('time') ?? '');
  const minutes = Number(form.get('minutes') ?? 30);
  const name = String(form.get('student_name') ?? '').trim().slice(0, 40);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time) || !name || !LENGTHS.includes(minutes)) redirect(`/admin/calendar?d=${day}`);
  const start = toMin(time);
  if (start < SLOT_START || start % 30 || start + minutes > SLOT_END) redirect(`/admin/calendar?d=${day}`);
  await admin.supabase.from('bookings').insert({
    day, start_time: time, minutes, student_name: name,
    info: String(form.get('info') ?? '').trim().slice(0, 80) || null,
    memo: String(form.get('memo') ?? '').trim().slice(0, 1000) || null,
  });
  revalidatePath('/admin', 'layout');
  redirect(`/admin/calendar?d=${day}`);
}

export async function deleteBooking(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const day = String(form.get('day') ?? '');
  await admin.supabase.from('bookings').delete().eq('id', String(form.get('id')));
  revalidatePath('/admin', 'layout');
  redirect(`/admin/calendar?d=${day}`);
}
