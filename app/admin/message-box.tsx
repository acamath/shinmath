'use client';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveDraft } from './message-actions';

/** 학생 정리표의 문자 줄. PC에서 써서 저장하고, 휴대폰에서 누르면 번호와 글이 채워진 문자 창이 뜸 */
export default function MessageBox({ phone, name, inquiryId, saved }: { phone: string; name: string; inquiryId?: string; saved: string }) {
  const [text, setText] = useState(saved);
  const [base, setBase] = useState(saved);
  const [note, setNote] = useState('');
  const [busy, start] = useTransition();
  // 다른 기기에서 저장한 글이 들어오면 바꿈. 여기서 고치던 글이 있으면 그대로 둠
  if (saved !== base) {
    if (text === base) setText(saved);
    setBase(saved);
  }
  const save = () => start(async () => {
    try { setNote((await saveDraft(phone, name, text, inquiryId)) ?? '저장했습니다.'); } catch { setNote('저장하지 못했습니다. 다시 눌러 주세요.'); }
  });
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setNote('복사했습니다.'); } catch { setNote('복사하지 못했습니다.'); }
  };
  const empty = !text.trim();
  return (
    <details open={!!saved}>
      <summary>문자 쓰기</summary>
      <div className="msg-box">
        <textarea aria-label={`${name} 학부모님께 보낼 문자`} value={text} maxLength={4000} onChange={(e) => { setText(e.target.value); setNote(''); }} />
        <div>
          {!empty && <a className="btn small msg-send" href={`sms:${phone}?body=${encodeURIComponent(text)}`}>문자 보내기</a>}
          <button type="button" className="btn small msg-save" disabled={busy || text === base} onClick={save}>{busy ? '저장 중' : '저장'}</button>
          {!empty && <button type="button" className="btn small ghost" onClick={copy}>복사</button>}
          {!empty && <button type="button" className="btn small ghost" onClick={() => { setText(''); setNote(''); }}>지우기</button>}
          <span className="muted" role="status">{note || (text !== base ? '저장 전' : '')}</span>
        </div>
      </div>
    </details>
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
