'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase-server';

/** 보낼 문자 글 저장. 빈 글이면 지움. 쓰던 글이 사라지지 않게 실패해도 화면을 옮기지 않고 이유만 돌려줌 */
export async function saveDraft(phone: string, name: string, body: string, inquiryId?: string): Promise<string | null> {
  const admin = await requireAdmin();
  if (!admin) return '로그인이 풀렸습니다. 글을 복사해 두고 다시 로그인해 주세요.';
  const table = admin.supabase.from('message_drafts');
  const { error } = body.trim()
    ? await table.upsert({ phone, student_name: name, body: body.slice(0, 4000), updated_at: new Date().toISOString() })
    : await table.delete().eq('phone', phone).eq('student_name', name);
  if (error) return '저장하지 못했습니다. 다시 눌러 주세요.';
  if (inquiryId) revalidatePath(`/admin/inquiries/${inquiryId}`);
  revalidatePath('/admin/cards');
  return null;
}
