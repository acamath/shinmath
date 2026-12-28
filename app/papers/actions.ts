'use server';
import { redirect } from 'next/navigation';
import { loginParent, logoutParent } from '@/lib/parent-auth';

export async function parentLogin(_prev: { error?: string }, form: FormData) {
  const error = await loginParent(String(form.get('pin') ?? '').replace(/\D/g, ''));
  if (error) return { error };
  redirect('/papers');
}

export async function parentLogout() {
  await logoutParent();
  redirect('/papers');
}
