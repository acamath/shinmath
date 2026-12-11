import QRCode from 'qrcode';
import { headers } from 'next/headers';

export default async function QrPage() {
  const h = await headers();
  const base = process.env.NEXT_PUBLIC_SITE_URL || `https://${h.get('host')}`;
  const url = `${base}/apply`;
  const svg = await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: '#4a2391', light: '#ffffff' } });
  const png = await QRCode.toDataURL(url, { width: 1200, margin: 2, color: { dark: '#4a2391', light: '#ffffff' } });
  return (
    <>
      <h1 className="page no-print">상담 신청 QR 코드</h1>
      <p className="lead no-print">인쇄하거나 이미지로 저장해 유리창·전단에 붙이세요. 찍으면 <b>{url}</b> 로 이동합니다.</p>
      <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 14, padding: 32, maxWidth: 420, textAlign: 'center' }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--navy)' }}>신수학 입학 상담</div>
        <div style={{ color: 'var(--muted)', marginBottom: 16 }}>카메라로 찍어 질문지를 남겨 주세요</div>
        <div dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <div className="row no-print" style={{ marginTop: 16 }}>
        <a className="btn" href={png} download="shinmath-qr.png">이미지 저장</a>
        <span className="muted">또는 브라우저의 인쇄(Ctrl+P)를 쓰세요.</span>
      </div>
    </>
  );
}
