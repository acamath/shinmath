/** 상담 예약: 30분 단위, 날짜·시간은 한국 시간 기준 */
export type Booking = { id: string; day: string; start_time: string; minutes: number; student_name: string; info: string | null; memo: string | null };

export const SLOT_START = 10 * 60; // 오전 10:00
export const SLOT_END = 22 * 60; // 오후 10:00 (마지막 칸 9:30)
export const LENGTHS = [30, 60, 90];

export const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const toHHMM = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
/** 15:00 → 오후 3:00 */
export const timeLabel = (t: string | number) => {
  const min = typeof t === 'number' ? t : toMin(t);
  const h = Math.floor(min / 60), m = min % 60;
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(m).padStart(2, '0')}`;
};
/** 한국 날짜 YYYY-MM-DD */
export const todayKST = (offsetDays = 0) => new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 10);
export const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export const dayLabel = (d: string) => {
  const dt = new Date(d + 'T00:00:00Z');
  return `${dt.getUTCMonth() + 1}월 ${dt.getUTCDate()}일 (${WEEK[dt.getUTCDay()]})`;
};
