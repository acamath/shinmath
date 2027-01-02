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
/** 스캔 PDF 올리기. 여러 개를 한 번에 고를 수 있고, 파일 이름 맨 앞의 날짜(261230)로 그날 기록에 들어감 */
export function FileUpload({ who }: { who: Who }) {
  const [busy, setBusy] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const one = async (file: File): Promise<string | null> => {
    if (file.size > MAX) return '30MB보다 작은 파일만 올릴 수 있습니다.';
    try {
      const r = await startUpload(who.phone, who.name, file.name, file.type);
      if ('error' in r) return r.error;
      const put = await fetch(r.url, { method: 'PUT', headers: { 'content-type': file.type }, body: file });
      if (!put.ok) throw new Error();
      return await finishUpload(who.phone, who.name, r.path, r.day, who.inquiryId);
    } catch { return '올리지 못했습니다. 다시 해 주세요.'; }
  };
  const upload = async (files: File[]) => {
    const bad: string[] = [];
    setErrors([]);
    for (const [i, f] of files.entries()) {
      setBusy(files.length > 1 ? `올리는 중 ${i + 1}/${files.length}` : '올리는 중');
      const fail = await one(f);
      if (fail) bad.push(`${f.name}: ${fail}`);
    }
    setBusy('');
    setErrors(bad);
  };
  return (
    <div className="no-print">
      <label className="btn ghost small upload">
        {busy || '스캔 PDF 올리기'}
        <input type="file" multiple accept="application/pdf,image/jpeg,image/png" disabled={!!busy}
          onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) upload(f); }} />
      </label>
      {errors.map((t) => <p key={t} className="error" role="alert">{t}</p>)}
    </div>
  );
}
