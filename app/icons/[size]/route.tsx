import { ImageResponse } from 'next/og';
import { BrandMark } from '@/lib/brand-mark';

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const px = size === '512' ? 512 : 192;
  return new ImageResponse(<BrandMark px={px} />, { width: px, height: px });
}
