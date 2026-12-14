'use client';
import { useState } from 'react';
import JSZip from 'jszip';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';

type Item = Record<string, unknown> & { id: string };

/** 추출 프로그램이 만든 zip (items.json + q/ + a/) 을 올림. 같은 문항은 덮어씀 */
export default function Upload() {
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState(0);
  const router = useRouter();
  const add = (s: string) => setLog((l) => [...l, s]);

  async function run(files: FileList) {
    setBusy(true); setLog([]);
    const db = supabaseBrowser();
    for (const file of Array.from(files)) {
      try {
        const zip = await JSZip.loadAsync(file);
        const items: Item[] = JSON.parse(await zip.file('items.json')!.async('string'));
        const folder = file.name.replace(/\.zip$/i, '');
        add(`${file.name}: ${items.length}문항 올리는 중…`);
        let done = 0;
        const jobs = items.flatMap((it) => (['q', 'a'] as const).map((k) => async () => {
          const f = zip.file(`${k}/${it.id}.webp`);
          if (!f) return;
          const blob = new Blob([await f.async('uint8array') as BlobPart], { type: 'image/webp' });
          const { error } = await db.storage.from('problems').upload(`${folder}/${k}/${it.id}.webp`, blob, { upsert: true, contentType: 'image/webp' });
          if (error) throw new Error(`${it.id} ${k}: ${error.message}`);
          done++; setProg(Math.round((done / (items.length * 2)) * 100));
        }));
        // 6개씩 동시에
        let idx = 0;
        await Promise.all(Array.from({ length: 6 }, async () => { while (idx < jobs.length) await jobs[idx++](); }));
        const rows = items.map((it) => ({
          id: it.id, book: it.book, grade: it.grade, term: it.term, unit_no: it.unit_no, unit: it.unit, kind: it.kind, round: it.round,
          no: it.no, page: it.page, answer: it.answer, mode: it.mode, blanks: it.blanks, match: it.match, choice: it.choice,
          ratio: it.ratio, explain: it.explain, text: it.text, doc: it.doc ?? null, context: it.context ?? null, q_path: `${folder}/q/${it.id}.webp`, a_path: `${folder}/a/${it.id}.webp`,
        }));
        // 한 번에 약 800KB씩 나눠 올림
        let batch: typeof rows = [], size = 0;
        const flush = async () => {
          if (!batch.length) return;
          const { error } = await db.from('problems').upsert(batch);
          if (error) throw new Error(error.message);
          batch = []; size = 0;
        };
        for (const r of rows) {
          const n = JSON.stringify(r).length;
          if (size + n > 800_000) await flush();
          batch.push(r); size += n;
        }
        await flush();
        add(`✓ ${file.name}: ${items.length}문항 완료`);
      } catch (e) {
        add(`✗ ${file.name}: ${(e as Error).message}`);
      }
    }
    setBusy(false); setProg(0);
    router.refresh();
  }

  return (
    <div className="panel">
      <strong>문항 올리기</strong>
      <p className="muted" style={{ margin: 0 }}>추출 프로그램이 만든 zip 파일을 고르세요 (여러 개 한 번에 가능).</p>
      <input type="file" accept=".zip" multiple disabled={busy} onChange={(e) => e.target.files && run(e.target.files)} />
      {busy && <div className="run-bar"><span style={{ width: `${prog}%` }} /></div>}
      {log.map((l, i) => <div key={i} className="muted">{l}</div>)}
    </div>
  );
}
