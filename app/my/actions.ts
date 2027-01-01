'use server';
import { redirect } from 'next/navigation';
import { loginParent, logoutParent } from '@/lib/parent-page';

export async function parentLogin(_prev: { error?: string }, form: FormData) {
  const error = await loginParent(String(form.get('pin') ?? ''));
  if (error) return { error };
  redirect('/my');
}

export async function parentLogout() {
  await logoutParent();
  redirect('/my');
}
