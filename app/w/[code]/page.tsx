import { redirect } from 'next/navigation';

/** 문제지 QR → 관리자 채점 화면 (로그인 안 했으면 로그인 후 이 화면으로 돌아옴) */
export default async function WorksheetQr({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  redirect(`/admin/w/${encodeURIComponent(code)}`);
}
