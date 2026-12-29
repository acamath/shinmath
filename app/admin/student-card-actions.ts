'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';

const toLines = (v: FormDataEntryValue | null) =>
  String(v ?? '').slice(0, 2000).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

/** 원장님이 고친 칸만 own_*에 저장. 자동 정리와 같은 칸은 null로 두어 계속 자동으로 바뀌게 함 */
export async function saveCard(form: FormData) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');
  const phone = String(form.get('phone'));
  const name = String(form.get('name'));
  const { data: cur } = await admin.supabase.from('student_cards')
    .select('auto_basic, auto_study, auto_request, auto_todo').eq('phone', phone).eq('student_name', name).maybeSingle();
  if (!cur) return;
  const own = (next: string[], auto: string[]) => (next.join('\n') === auto.join('\n') ? null : next);
  const { error } = await admin.supabase.from('student_cards').update({
    own_basic: own(toLines(form.get('basic')), cur.auto_basic),
    own_study: own(toLines(form.get('study')), cur.auto_study),
    own_request: own(toLines(form.get('request')), cur.auto_request),
    own_todo: own(toLines(form.get('todo')), cur.auto_todo),
    own_at: new Date().toISOString(),
  }).eq('phone', phone).eq('student_name', name);
  if (error) throw new Error('정리표를 저장하지 못했습니다.');
  const inquiry = String(form.get('inquiry') ?? '');
  if (inquiry) revalidatePath(`/admin/inquiries/${inquiry}`);
  revalidatePath('/admin/cards');
}
