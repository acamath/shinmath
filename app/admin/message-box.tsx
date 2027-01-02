'use client';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteMessage, saveMessage, startImage } from './message-actions';
import { MAX_IMAGES, type Draft, type Messages } from '@/lib/messages';

const same = (a: Draft, b: Draft) => a.body === b.body && a.images.join() === b.images.join();
const src = (name: string) => `/admin/message-image/${name}`;
const EMPTY: Draft = { body: '', images: [] };
const when = (iso: string) => new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' });

/** 문자로 보내기 알맞게 긴 쪽 1600px JPG로 줄임 */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error())), 'image/jpeg', 0.85));
}

/** 학생 개인 페이지의 문자 줄. PC에서 써서 저장하고 휴대폰에서 보냄. 보내면 아래 '보낸 문자'로 옮기고 칸을 비움 */
export default function MessageBox({ phone, name, inquiryId, messages }: { phone: string; name: string; inquiryId?: string; messages: Messages }) {
  const saved = messages.draft;
  const [now, setNow] = useState(saved);
  const [base, setBase] = useState(saved);
  const [note, setNote] = useState('');
  const [open, setOpen] = useState(!same(saved, EMPTY));
  const [adding, setAdding] = useState(false);
  const [files, setFiles] = useState<{ key: string; list: File[] }>({ key: '', list: [] });
  const [busy, start] = useTransition();
  // 다른 기기에서 저장한 글이 들어오면 바꿈. 여기서 고치던 글이 있으면 그대로 둠
  if (!same(saved, base)) {
    if (same(now, base)) { setNow(saved); if (!same(saved, EMPTY)) { setOpen(true); setNote(''); } }
    setBase(saved);
  }
  const key = now.images.join();
  // 휴대폰에서는 누르자마자 보낼 수 있게 그림을 미리 받아 둠
  useEffect(() => {
    if (!key || !open || matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let on = true;
    Promise.all(key.split(',').map(async (n, i) => {
      const r = await fetch(src(n));
      if (!r.ok) throw new Error();
      return new File([await r.blob()], `image${i + 1}.jpg`, { type: 'image/jpeg' });
    })).then((list) => { if (on) setFiles({ key, list }); }, () => { if (on) setNote('그림을 불러오지 못했습니다. 화면을 새로 열어 주세요.'); });
    return () => { on = false; };
  }, [key, open]);

  const edit = (d: Partial<Draft>) => { setNow((p) => ({ ...p, ...d })); setNote(''); };
  const save = () => start(async () => {
    try { setNote((await saveMessage(phone, name, now, false, inquiryId)) ?? '저장했습니다.'); } catch { setNote('저장하지 못했습니다. 다시 눌러 주세요.'); }
  });
  /** 보낸 문자로 옮김. 옮기지 못하면 글을 칸에 그대로 둠 */
  const moveToSent = (after: string) => start(async () => {
    let fail: string | null;
    try { fail = await saveMessage(phone, name, now, true, inquiryId); } catch { fail = ''; }
    if (fail === null) { setNow(EMPTY); setNote(after); } else setNote(`보낸 문자로 옮기지 못했습니다. ${fail}`);
  });
  const share = async () => {
    const data: ShareData = { files: files.list, ...(now.body.trim() ? { text: now.body } : {}) };
    if (!navigator.canShare?.(data)) return setNote('이 브라우저에서는 그림을 보낼 수 없습니다. 크롬에서 열어 주세요.');
    if (now.body.trim()) navigator.clipboard?.writeText(now.body).catch(() => {});
    try { await navigator.share(data); } catch (e) {
      return setNote((e as Error).name === 'AbortError' ? '' : '문자 앱을 열지 못했습니다. 다시 눌러 주세요.');
    }
    moveToSent('보낸 문자로 옮겼습니다.');
  };
  const addImages = async (list: File[]) => {
    const pics = list.filter((f) => f.type.startsWith('image/'));
    if (!pics.length) return;
    if (now.images.length + pics.length > MAX_IMAGES) return setNote(`그림은 ${MAX_IMAGES}장까지 넣을 수 있습니다.`);
    setAdding(true); setNote('');
    try {
      for (const f of pics) {
        const blob = await shrink(f);
        const r = await startImage();
        if ('error' in r) { setNote(r.error); break; }
        const put = await fetch(r.url, { method: 'PUT', headers: { 'content-type': 'image/jpeg' }, body: blob });
        if (!put.ok) throw new Error();
        setNow((p) => ({ ...p, images: [...p.images, r.name] }));
      }
    } catch { setNote('그림을 올리지 못했습니다. 다시 해 주세요.'); }
    setAdding(false);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(now.body); setNote('복사했습니다.'); } catch { setNote('복사하지 못했습니다.'); }
  };
  const again = (d: Draft) => {
    setOpen(true);
    if (!same(now, EMPTY)) return setNote('쓰던 글이 있습니다. 먼저 보내거나 지워 주세요.');
    edit({ body: d.body, images: d.images });
  };
  const remove = (id: string) => {
    if (!window.confirm('보낸 문자 기록을 지울까요?')) return;
    start(async () => { try { setNote((await deleteMessage(id, inquiryId)) ?? ''); } catch { setNote('지우지 못했습니다. 다시 눌러 주세요.'); } });
  };
  const empty = same(now, EMPTY) || (!now.body.trim() && !now.images.length);
  const dirty = !same(now, base);
  const wait = busy || adding;
  return (
    <>
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>문자 쓰기</summary>
        <div className="msg-box">
          <textarea aria-label={`${name} 학부모님께 보낼 문자`} value={now.body} maxLength={4000} readOnly={busy}
            onChange={(e) => edit({ body: e.target.value })}
            onPaste={(e) => { const f = [...e.clipboardData.files]; if (f.length && !wait) { e.preventDefault(); addImages(f); } }} />
          {now.images.length > 0 && (
            <div className="msg-pics">
              {now.images.map((n) => (
                <span key={n}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src(n)} alt="넣은 그림" />
                  <button type="button" aria-label="그림 빼기" disabled={wait} onClick={() => edit({ images: now.images.filter((x) => x !== n) })}>×</button>
                </span>
              ))}
            </div>
          )}
          <div className="msg-btns">
            {!empty && !adding && (now.images.length
              ? <button type="button" className="btn small msg-send" disabled={busy || files.key !== key} onClick={share}>{files.key === key ? '문자 보내기' : '그림 준비 중'}</button>
              : <a className="btn small msg-send" href={`sms:${phone}?body=${encodeURIComponent(now.body)}`} onClick={() => { if (!busy) moveToSent('보낸 문자로 옮겼습니다.'); }}>문자 보내기</a>)}
            <button type="button" className="btn small msg-save" disabled={wait || !dirty} onClick={save}>{busy ? '저장 중' : '저장'}</button>
            <label className="btn small ghost upload">
              {adding ? '넣는 중' : '그림 넣기'}
              <input type="file" accept="image/*" multiple disabled={wait} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; addImages(f); }} />
            </label>
            {!!now.body.trim() && <button type="button" className="btn small ghost" onClick={copy}>복사</button>}
            {!empty && <button type="button" className="btn small ghost" disabled={wait} onClick={() => edit(EMPTY)}>지우기</button>}
            <span className="muted" role="status">{note || (dirty && !wait ? '저장 전' : '')}</span>
          </div>
          {now.images.length > 0 && (
            <p className="muted msg-send">그림이 있으면 문자 앱과 받는 사람을 직접 골라야 합니다. 번호: {phone.replace(/^(\d{3})(\d+)(\d{4})$/, '$1-$2-$3')}{now.body.trim() ? '. 글이 빠져 있으면 길게 눌러 붙여 넣으세요.' : ''}</p>
          )}
        </div>
      </details>
      {messages.sent.length > 0 && (
        <details className="msg-sent">
          <summary>보낸 문자 {messages.sent.length}</summary>
          {messages.sent.map((m) => (
            <div key={m.id}>
              <b>{when(m.sent_at!)}</b>
              {m.body && <p>{m.body}</p>}
              {m.images.length > 0 && (
                <div className="msg-pics">{m.images.map((n) => (
                  <a key={n} href={src(n)} target="_blank">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src(n)} alt="보낸 그림" loading="lazy" />
                  </a>
                ))}</div>
              )}
              <div className="msg-btns">
                <button type="button" className="btn small ghost" disabled={wait} onClick={() => again(m)}>다시 쓰기</button>
                <button type="button" className="btn small ghost danger" disabled={wait} onClick={() => remove(m.id)}>삭제</button>
              </div>
            </div>
          ))}
        </details>
      )}
    </>
  );
}

/** 열어 둔 화면으로 돌아오면 새로 저장한 글을 불러옴 (PC에서 저장 → 휴대폰에서 보기) */
export function RefreshOnShow() {
  const router = useRouter();
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible') router.refresh(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [router]);
  return null;
}
