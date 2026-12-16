import { requireAdmin } from '@/lib/supabase-server';
import { Booking, todayKST } from '@/lib/bookings';
import CalendarView from './view';

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; d?: string; t?: string }> }) {
  const sp = await searchParams;
  const admin = (await requireAdmin())!;
  const today = todayKST();
  const day = sp.d && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) ? sp.d : null;
  const month = (sp.m && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : (day ?? today).slice(0, 7));
  const [y, mo] = month.split('-').map(Number);
  const last = `${month}-${String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, '0')}`;
  const { data, error } = await admin.supabase.from('bookings').select('id, day, start_time, minutes, student_name, info, memo')
    .gte('day', `${month}-01`).lte('day', last).order('day').order('start_time');
  const pickTime = sp.t && /^\d{2}:\d{2}$/.test(sp.t) ? sp.t : null;
  return <CalendarView month={month} day={day} pickTime={pickTime} list={(data ?? []) as Booking[]} today={today} error={error?.message} />;
}
