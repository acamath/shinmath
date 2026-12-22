'use server';
import { supabaseServer } from '@/lib/supabase-server';
import { FREE_DAYS, FREE_TIMES, isOpenSlot } from '@/lib/free';
import { GRADES, STUDY_KINDS, SEMESTERS } from '@/lib/questions';

const ALLOWED_SLOTS = new Set(FREE_DAYS.flatMap((d) => FREE_TIMES.map((t) => `${d.key} ${t}`)));
const ALLOWED_HIST = new Set(GRADES.flatMap((g) => STUDY_KINDS.flatMap((k) => SEMESTERS.map((sem) => `${g} ${k} ${sem}`))));
const clean = (name: string, last4: string) => ({ name: name.trim().slice(0, 30), last4: last4.replace(/\D/g, '') });

export type Found = { ok: true; grade: string; free: string[]; memo: string; history: string[] } | { ok: false; error: string };

export async function lookupFree(nameIn: string, last4In: string): Promise<Found> {
  const { name, last4 } = clean(nameIn, last4In);
  if (!name) return { ok: false, error: '학생 이름을 입력해 주세요.' };
  if (!/^\d{4}$/.test(last4)) return { ok: false, error: '연락처 끝 4자리를 입력해 주세요.' };
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc('free_lookup', { p_name: name, p_last4: last4 });
  if (error) {
    console.error('free_lookup failed', error);
    return { ok: false, error: '잠시 후 다시 시도해 주세요.' };
  }
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return { ok: false, error: '신청 내역이 없습니다. 이름과 번호를 확인해 주세요.' };
  return { ok: true, grade: row.grade, free: ((row.free ?? []) as string[]).filter((v) => ALLOWED_SLOTS.has(v)), memo: row.memo ?? '', history: ((row.history ?? []) as string[]).filter((v) => ALLOWED_HIST.has(v)) };
}

export async function saveFree(nameIn: string, last4In: string, freeIn: string[], memoIn: string, histIn: string[]): Promise<{ ok: boolean; error?: string }> {
  const { name, last4 } = clean(nameIn, last4In);
  const found = await lookupFree(name, last4);
  if (!found.ok) return { ok: false, error: found.error };
  // 마감된 날짜(수업 전날 자정 지남)·막아 둔 칸은 원래 신청 그대로, 열린 칸만 바꿀 수 있음
  // 막아 둔 칸은 이미 신청한 경우에만 그대로 남김
  const kept = found.free.filter((v) => !isOpenSlot(v));
  const free = [...new Set([...kept, ...freeIn.filter((v) => ALLOWED_SLOTS.has(v) && isOpenSlot(v))])].sort();
  if (!free.length) return { ok: false, error: '무료수업 시간을 골라 주세요.' };
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc('free_update', { p_name: name, p_last4: last4, p_free: free, p_memo: memoIn.trim().slice(0, 1000), p_history: [...new Set(histIn)].filter((v) => ALLOWED_HIST.has(v)) });
  if (error || !data) {
    console.error('free_update failed', error);
    return { ok: false, error: '저장 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.' };
  }
  return { ok: true };
}
