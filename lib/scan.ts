// 양식지 QR: SHM|고유번호|이름|학교|학년|HW/TS/BR
export const KINDS: Record<string, string> = { HW: '숙제', TS: '테스트', BR: '독후감' };

export type SheetQr = { raw: string; code: string; name: string; school: string; grade: string; kind: string };

export function parseQr(raw: string): SheetQr | null {
  const p = raw.trim().split('|');
  if (p.length < 6 || p[0] !== 'SHM' || !/^\d{6,10}$/.test(p[1]) || !p[2]) return null;
  return { raw: raw.trim(), code: p[1], name: p[2], school: p[3], grade: p[4], kind: p[5] };
}

export const kindName = (k: string) => KINDS[k] ?? k;

/** 한국 시간 기준 YYMMDD-HHMMSS */
export function stamp(d = new Date()) {
  const s = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul', year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).format(d); // 26-12-12 15:30:12
  return s.replace(/-/g, '').replace(' ', '-').replace(/:/g, '');
}

/** 내려받을 때 파일 이름: 이름 종류 YYMMDD-HHMMSS.jpg */
export const downloadName = (name: string, kind: string, path: string) => {
  const st = path.split('/').pop()!.slice(0, 13);
  return `${name} ${kindName(kind)} ${st}.jpg`;
};
