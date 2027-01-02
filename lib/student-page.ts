import type { SupabaseClient } from '@supabase/supabase-js';

/** 시험용 학생의 학년 칸. 학생 수를 세거나 문자를 모을 때는 빠지는 사람들 */
export const TEST_GRADE = '시험용';
/** 학부모 화면을 모든 학부모에게 열지. 원장님이 알리고 열기로 할 때까지 먼저 시험해 보는 학생만 */
export const PARENT_OPEN = false;
/** 정원, 명단, 학년 모두 실제 학생과 똑같이 다루면서 학부모 화면만 먼저 여는 학생 (이름, 연락처 끝 4자리) */
const TRIAL = [['신예준', '8414']];
export const canOpen = (s: { phone: string; name: string; grade: string | null }) =>
  PARENT_OPEN || s.grade === TEST_GRADE || TRIAL.some(([name, last]) => s.name === name && s.phone.endsWith(last));

export const BUCKET = 'answers';
export const KEEP_DAYS = 14;
export const keepUntil = () => new Date(Date.now() + KEEP_DAYS * 86400000).toISOString();

const KEYS = ['basic', 'study', 'plan', 'good', 'weak', 'request', 'todo'] as const;
export type CardKey = (typeof KEYS)[number];
export type StudentCard = { [K in `auto_${CardKey}`]: string[] } & { [K in `own_${CardKey}`]: string[] | null };
export const CARD_KEYS: readonly CardKey[] = KEYS;
export const CARD_COLS = KEYS.flatMap((k) => [`auto_${k}`, `own_${k}`]).join(', ');
/** 원장님이 고친 칸이 있으면 그것, 없으면 자동 정리 */
export const cardLines = (card: StudentCard, k: CardKey) => card[`own_${k}`] ?? card[`auto_${k}`];

/** 공부한 데까지 적은 줄 가운데 이것으로 시작하는 줄이 교재 */
export const BOOK = '(교재)';
export const hasBook = (card: StudentCard) => cardLines(card, 'study').some((t) => t.startsWith(BOOK) && t.slice(BOOK.length).trim());

export type StudentRecord = { id: string; phone: string; student_name: string; day: string; lines: string[]; file: string | null; file_expires_at: string | null };
export const RECORD_COLS = 'id, phone, student_name, day, lines, file, file_expires_at';
/** 보관함 파일 이름: <기록 id>/<파일 id>.<보이는 이름(base64url)>.<종류>. 보관함은 한글 이름을 받지 않아 이렇게 적음 */
export const FILE_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}(\.[A-Za-z0-9_-]+)?\.(pdf|jpg|png)$/;
export const fileLabel = (path: string) => {
  const p = path.split('/')[1]?.split('.') ?? [];
  return p.length === 3 ? Buffer.from(p[1], 'base64url').toString('utf8') : '답안지';
};
/** "261230 김민호 답안지.pdf" → 2026-12-30, 답안지. 날짜가 없으면 day는 null */
export function readFileName(fileName: string, student: string) {
  let s = fileName.normalize('NFC').replace(/\.[^.]*$/, '').trim();
  const m = s.match(/^(\d{2})(\d{2})(\d{2})(?!\d)/);
  const iso = m && `20${m[1]}-${m[2]}-${m[3]}`;
  const day = iso && !Number.isNaN(Date.parse(iso)) && new Date(iso).toISOString().startsWith(iso) ? iso : null;
  if (day) s = s.slice(6);
  s = s.replace(student, ' ').replace(/[_\s]+/g, ' ').replace(/^[-\s]+|[-\s]+$/g, '').slice(0, 40);
  return { day, label: !s ? '답안지' : /^\d+$/.test(s) ? `답안지 ${s}` : s };
}
export const expireText = (iso: string) => new Date(iso).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });
export const fileLive = (r: StudentRecord) => !!r.file && !!r.file_expires_at && Date.parse(r.file_expires_at) > Date.now();

/** 체크할 수 있는 칸. 요청사항, 챙길 일, 수업료, 연락 기록, 문자는 여기에 없어서 학부모에게 갈 수 없음 */
export const OPEN_PARTS = [
  ['basic', '기본정보'], ['regular', '정규수업'], ['study', '학습정보'], ['plan', '공부 방향'], ['good', '강점'], ['weak', '약점'],
] as const;
export const PART = /^(basic|regular|study|plan|good|weak|(rec|file):[0-9a-f-]{36})$/;
export const shareKey = (part: string, line: string) => `${part}\n${line}`;

export const openSections = (card: StudentCard, regular: string[] | undefined) =>
  OPEN_PARTS.map(([part, label]) => ({ part, label, lines: part === 'regular' ? regular : cardLines(card, part) }));

export type SharedView = {
  sections: { label: string; lines: string[] }[];
  records: { id: string; day: string; lines: string[]; file: string | null; until: string | null }[];
};
/** 학부모에게 보낼 내용: 지금 있는 줄 가운데 체크한 줄만 */
export function sharedView(card: StudentCard, regular: string[] | undefined, records: StudentRecord[], shares: Set<string>): SharedView {
  const pick = (part: string, lines: string[] | undefined) => (lines ?? []).filter((l) => shares.has(shareKey(part, l)));
  return {
    sections: openSections(card, regular).map((s) => ({ label: s.label, lines: pick(s.part, s.lines) })).filter((s) => s.lines.length),
    records: records.map((r) => ({
      id: r.id, day: r.day, lines: pick(`rec:${r.id}`, r.lines), ...(fileLive(r) && shares.has(shareKey(`file:${r.id}`, r.file!)) ? { file: fileLabel(r.file!), until: r.file_expires_at } : { file: null, until: null }),
    })).filter((r) => r.lines.length || r.file),
  };
}

export const dayText = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' });

export type PageExtra = { records: StudentRecord[]; shares: Set<string>; code: string | null };
type ShareRow = { phone: string; student_name: string; part: string; line: string };

/** 개인 페이지에 더 필요한 것(수업 기록, 체크, 학부모 번호). phone을 주면 그 연락처만. 불러오지 못하면 null */
export async function loadExtras(db: SupabaseClient, phone?: string) {
  const all = async <T>(table: string, cols: string, order: string[]): Promise<T[] | null> => {
    const out: T[] = [];
    for (let from = 0; ; from += 1000) {
      let q = db.from(table).select(cols);
      if (phone) q = q.eq('phone', phone);
      for (const o of order) q = q.order(o, { ascending: o !== 'day' });
      const { data, error } = await q.range(from, from + 999);
      if (error) return null;
      out.push(...(data as T[]));
      if (data.length < 1000) return out;
    }
  };
  const [records, shares, codes] = await Promise.all([
    all<StudentRecord>('student_records', RECORD_COLS, ['day', 'created_at', 'id']),
    all<ShareRow>('student_shares', 'phone, student_name, part, line', ['phone', 'student_name', 'part', 'line']),
    all<{ phone: string; code: string }>('parent_codes', 'phone, code', ['phone']),
  ]);
  if (!records || !shares || !codes) return null;
  return (ph: string, name: string): PageExtra => ({
    records: records.filter((r) => r.phone === ph && r.student_name === name),
    shares: new Set(shares.filter((s) => s.phone === ph && s.student_name === name).map((s) => shareKey(s.part, s.line))),
    code: codes.find((c) => c.phone === ph)?.code ?? null,
  });
}
