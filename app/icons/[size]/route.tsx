import { ImageResponse } from 'next/og';
import { BrandMark } from '@/lib/brand-mark';

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const admin = size.startsWith('admin-'); // 관리자용은 색을 바꿔 구분
  const n = size.replace('admin-', '');
  const px = n === '512' ? 512 : n === '180' ? 180 : 192;
  return new ImageResponse(<BrandMark px={px} admin={admin} />, { width: px, height: px });
}
