'use client';
import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';

/** 화면에 가까워진 쪽만 그림으로 바꿈. 휴대폰 메모리를 아끼려고 그린 뒤 JPEG로 바꿔 둠 */
function Page({ doc, no }: { doc: PDFDocumentProxy; no: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState('');
  const [bad, setBad] = useState(false);
  useEffect(() => {
    let url = '', gone = false;
    const draw = async () => {
      try {
        const page = await doc.getPage(no);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 1600 / base.width });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
        const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85));
        canvas.width = canvas.height = 0;
        page.cleanup();
        if (!blob) throw new Error('no image');
        if (gone) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      } catch (e) { if (!gone) { console.error(e); setBad(true); } }
    };
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); draw(); } }, { rootMargin: '1200px' });
    io.observe(box.current!);
    return () => { gone = true; io.disconnect(); if (url) URL.revokeObjectURL(url); };
  }, [doc, no]);
  return (
    <div ref={box} className={src ? 'pdf-page' : 'pdf-page wait'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt={`${no}쪽`} /> : bad ? <p className="error">{no}쪽을 열지 못했습니다.</p> : null}
    </div>
  );
}

export default function Pages({ src, pdf }: { src: string; pdf: boolean }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!pdf) return;
    let gone = false, opened: PDFDocumentProxy | undefined;
    (async () => {
      try {
        const [lib, res] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), fetch(src)]);
        if (!res.ok) throw new Error(String(res.status));
        lib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
        const d = await lib.getDocument({ data: await res.arrayBuffer(), isEvalSupported: false }).promise;
        opened = d;
        if (gone) d.destroy(); else setDoc(d);
      } catch (e) { if (!gone) { console.error(e); setError(true); } }
    })();
    return () => { gone = true; opened?.destroy(); };
  }, [src, pdf]);
  // eslint-disable-next-line @next/next/no-img-element
  if (!pdf) return <div className="pdf-page"><img src={src} alt="답안지" /></div>;
  if (error) return <p className="error" role="alert">열지 못했습니다. <a href={src}>파일로 열기</a></p>;
  if (!doc) return <p className="muted" style={{ textAlign: 'center' }}>여는 중…</p>;
  return <>{Array.from({ length: doc.numPages }, (_, i) => <Page key={i} doc={doc} no={i + 1} />)}</>;
}
