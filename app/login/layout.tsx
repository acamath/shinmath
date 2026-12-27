import type { Metadata } from 'next';
import { adminApp } from '@/lib/admin-app';

export const metadata: Metadata = adminApp;

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
