'use client';
import { startTransition, useOptimistic, useState, type ReactNode } from 'react';
import { finishUpload, setShare, startUpload } from './page-actions';

export type Who = { phone: string; name: string; inquiryId?: string };

/** 체크하면 바로 저장되고 학부모 화면에 보임. 저장하지 못하면 원래대로 돌아감 */
export function ShareCheck({ who, part, line, on, children }: { who: Who; part: string; line: string; on: boolean; children?: ReactNode }) {
  const [checked, setChecked] = useOptimistic(on);
  const [error, setError] = useState<string | null>(null);
  const change = (next: boolean) => startTransition(async () => {
    setChecked(next);
    let fail: string | null;
    try { fail = await setShare(who.phone, who.name, part, line, next, who.inquiryId); } catch { fail = '저장하지 못했습니다. 다시 눌러 주세요.'; }
    startTransition(() => setError(fail));
  });
  return (
    <div className="ck">
      <label>
        <input type="checkbox" checked={checked} onChange={(e) => change(e.target.checked)} />
        <span>{children ?? line}</span>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

const MAX = 30 * 1024 * 1024;
export function FileUpload({ who, id, has }: { who: Who; id: string; has: boolean }) {
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});
  const upload = async (file: File) => {
    if (file.size > MAX) return setState({ error: '30MB보다 작은 파일만 올릴 수 있습니다.' });
    setState({ busy: true });
    try {
      const r = await startUpload(id, file.type);
      if ('error' in r) return setState({ error: r.error });
      const put = await fetch(r.url, { method: 'PUT', headers: { 'content-type': file.type }, body: file });
      if (!put.ok) throw new Error();
      const fail = await finishUpload(id, r.path, who.inquiryId);
      setState(fail ? { error: fail } : {});
    } catch { setState({ error: '올리지 못했습니다. 다시 해 주세요.' }); }
  };
  return (
    <div>
      <label className="btn ghost small upload">
        {state.busy ? '올리는 중…' : has ? '답안지 바꾸기' : '답안지 올리기'}
        <input type="file" accept="application/pdf,image/jpeg,image/png" disabled={state.busy}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
      </label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </div>
  );
}
