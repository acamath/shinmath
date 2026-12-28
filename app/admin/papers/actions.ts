'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';

/** PC 프로그램 연결을 모두 끊음. 다시 쓰려면 PC에서 Authenticator 숫자를 한 번 입력 */
export async function disconnectPcs() {
  const a = await requireAdmin();
  if (!a) redirect('/admin/login');
  await a.supabase.from('pc_tokens').delete().neq('token_hash', '');
  revalidatePath('/admin/papers');
}
