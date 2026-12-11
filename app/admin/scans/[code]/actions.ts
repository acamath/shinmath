'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase-server';

export async function deleteScan(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) return;
  const id = String(form.get('id'));
  const { data } = await admin.supabase.from('scans').select('path, thumb_path, student_code').eq('id', id).maybeSingle();
  if (!data) return;
  await admin.supabase.storage.from('scans').remove([data.path]);
  if (data.thumb_path) await admin.supabase.storage.from('scan-thumbs').remove([data.thumb_path]);
  await admin.supabase.from('scans').delete().eq('id', id);
  revalidatePath(`/admin/scans/${data.student_code}`);
}
