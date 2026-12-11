import type { Metadata, Viewport } from 'next';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase-server';
import Scanner from './scanner';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '촬영', manifest: '/scan.webmanifest' };
export const viewport: Viewport = { themeColor: '#000000' };

export default async function ScanPage() {
  if (!(await requireAdmin())) redirect('/login?next=/scan');
  return <Scanner />;
}
