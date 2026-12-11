'use client';
import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { createBrowserClient } from '@supabase/ssr';
import { parseQr, kindName, stamp, type SheetQr } from '@/lib/scan';

type Shot = { key: number; q: SheetQr; time: string; thumb: string; full: Blob; small: Blob; state: 'up' | 'ok' | 'err'; id?: string; path?: string; thumbPath?: string };

const STABLE_MS = 600;   // 같은 QR이 이만큼 보이면 촬영
const GAP_MS = 1200;     // QR이 이만큼 사라져야 같은 학생 다음 장을 찍음
const MAX_SIDE = 2400;   // 저장 사진 긴 변(px)
const THUMB_SIDE = 360;

// BarcodeDetector 는 갤럭시탭 크롬에 있음. 없으면 jsQR
type BD = { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> };
declare global { interface Window { BarcodeDetector?: new (o: { formats: string[] }) => BD } }

function toBlob(c: HTMLCanvasElement, q: number) {
  return new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('사진 변환 실패'))), 'image/jpeg', q));
}
function scaled(src: CanvasImageSource, w: number, h: number, max: number) {
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export default function Scanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const supa = useRef(createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!));
  const cur = useRef<{ raw: string | null; since: number; last: number; locked: string | null }>({ raw: null, since: 0, last: 0, locked: null });
  const [started, setStarted] = useState(false);
  const [err, setErr] = useState('');
  const [seen, setSeen] = useState<SheetQr | null>(null);
  const [flash, setFlash] = useState(false);
  const [shots, setShots] = useState<Shot[]>([]);
  const [msg, setMsg] = useState('');

  const patch = (key: number, p: Partial<Shot>) => setShots((l) => l.map((s) => (s.key === key ? { ...s, ...p } : s)));

  function beep() {
    const a = audio.current; if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.value = 1320; g.gain.value = 0.15;
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.12);
  }

  async function upload(s: Shot) {
    patch(s.key, { state: 'up' });
    const sb = supa.current;
    const file = `${stamp(new Date(s.key))}-${s.q.kind}.jpg`;
    const path = `${s.q.code}/${file}`;
    try {
      const a = await sb.storage.from('scans').upload(path, s.full, { contentType: 'image/jpeg', upsert: true });
      if (a.error) throw a.error;
      const b = await sb.storage.from('scan-thumbs').upload(path, s.small, { contentType: 'image/jpeg', upsert: true });
      if (b.error) throw b.error;
      const { data, error } = await sb.from('scans').upsert({
        student_code: s.q.code, student_name: s.q.name, school: s.q.school, grade: s.q.grade, kind: s.q.kind, qr: s.q.raw, path, thumb_path: path,
      }, { onConflict: 'path' }).select('id').single();
      if (error) throw error;
      patch(s.key, { state: 'ok', id: data.id, path });
      setMsg('');
    } catch (e) {
      patch(s.key, { state: 'err' });
      setMsg(`저장 실패: ${(e as Error).message}`);
    }
  }

  async function capture(q: SheetQr) {
    const v = videoRef.current; if (!v || !v.videoWidth) return;
    const big = scaled(v, v.videoWidth, v.videoHeight, MAX_SIDE);
    const small = scaled(big, big.width, big.height, THUMB_SIDE);
    setFlash(true); setTimeout(() => setFlash(false), 180); beep();
    const [fb, sbl] = await Promise.all([toBlob(big, 0.85), toBlob(small, 0.7)]);
    const now = Date.now();
    const shot: Shot = {
      key: now, q, full: fb, small: sbl, thumb: URL.createObjectURL(sbl), state: 'up',
      time: new Date(now).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    setShots((l) => [shot, ...l].slice(0, 30));
    upload(shot);
  }

  async function remove(s: Shot) {
    setShots((l) => l.filter((x) => x.key !== s.key));
    if (!s.path) return;
    const sb = supa.current;
    await Promise.all([sb.storage.from('scans').remove([s.path]), sb.storage.from('scan-thumbs').remove([s.path])]);
    if (s.id) await sb.from('scans').delete().eq('id', s.id);
  }

  function shutter() {
    const c = cur.current;
    const q = c.raw ? parseQr(c.raw) : null;
    if (!q) { setMsg('QR이 안 보입니다'); setTimeout(() => setMsg(''), 2000); return; }
    c.locked = c.raw;
    capture(q);
  }

  async function start() {
    setErr('');
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audio.current = new Ctx(); await audio.current.resume();
    } catch { /* 소리 없이 진행 */ }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } },
      });
      const track = stream.getVideoTracks()[0];
      track.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => {});
      const v = videoRef.current!;
      v.srcObject = stream; await v.play();
      document.documentElement.requestFullscreen?.().catch(() => {});
      setStarted(true);
    } catch (e) {
      setErr(`카메라를 열 수 없습니다: ${(e as Error).message}`);
    }
  }

  // 화면 꺼짐 방지
  useEffect(() => {
    if (!started) return;
    let lock: { release: () => Promise<void> } | null = null;
    const get = () => (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<typeof lock> } }).wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    get();
    const onVis = () => { if (document.visibilityState === 'visible') get(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); lock?.release(); };
  }, [started]);

  // QR 읽기 반복
  useEffect(() => {
    if (!started) return;
    let stop = false;
    const det = window.BarcodeDetector ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    let shown: string | null = null;

    async function read(): Promise<string | null> {
      const v = videoRef.current; if (!v || !v.videoWidth) return null;
      const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
      canvas.width = Math.round(v.videoWidth * k); canvas.height = Math.round(v.videoHeight * k);
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      if (det) {
        try {
          const r = await det.detect(canvas);
          const hit = r.find((x) => parseQr(x.rawValue));
          return hit ? hit.rawValue : null;
        } catch { /* jsQR 로 */ }
      }
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
      return r && parseQr(r.data) ? r.data : null;
    }

    async function loop() {
      while (!stop) {
        const raw = await read();
        const now = performance.now();
        const c = cur.current;
        if (raw) {
          if (raw !== c.raw) { c.raw = raw; c.since = now; }
          c.last = now;
          if (c.locked && c.locked !== raw) c.locked = null;      // 다른 학생 종이
          if (!c.locked && now - c.since >= STABLE_MS) { c.locked = raw; capture(parseQr(raw)!); }
        } else if (c.raw && now - c.last > GAP_MS) {
          c.raw = null; c.locked = null;                          // 종이를 치움 → 다음 장 준비
        }
        if (c.raw !== shown) { shown = c.raw; setSeen(c.raw ? parseQr(c.raw) : null); }
        await new Promise((r) => setTimeout(r, 150));
      }
    }
    loop();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  const busy = shots.filter((s) => s.state === 'up').length;

  return (
    <div className="scan">
      <video ref={videoRef} playsInline muted />
      {flash && <div className="scan-flash" />}
      {!started && (
        <div className="scan-start">
          <strong>신수학 촬영</strong>
          <button className="btn" onClick={start}>시작</button>
          {err && <p className="error">{err}</p>}
        </div>
      )}
      {started && (
        <>
          <div className={`scan-status ${seen ? 'on' : ''}`}>
            {seen ? `${seen.name} · ${kindName(seen.kind)}` : 'QR 대기'}
            {busy > 0 && <span className="scan-busy">올리는 중 {busy}</span>}
          </div>
          {msg && <div className="scan-msg">{msg}</div>}
          <button className="scan-shutter" onClick={shutter} aria-label="찍기" />
          <div className="scan-strip">
            {shots.map((s) => (
              <figure key={s.key} className={`scan-shot ${s.state}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumb} alt="" />
                <figcaption>{s.q.name} {kindName(s.q.kind)}<br />{s.time} {s.state === 'ok' ? '✓' : s.state === 'up' ? '…' : '!'}</figcaption>
                {s.state === 'err' && <button onClick={() => upload(s)}>다시</button>}
                <button className="x" onClick={() => remove(s)} aria-label="지우기">×</button>
              </figure>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
