import { slotTicks, untilText } from '@/lib/enroll';

/** 듣는 시간: 처음에는 교시 전체 */
export function TimeSelect({ label, time, suffix = '' }: { label: string; time?: string; suffix?: string }) {
  const ticks = slotTicks(label);
  const [from, to] = time?.split(' ~ ') ?? [ticks[0], ticks[ticks.length - 1]];
  return (
    <span className="row" style={{ gap: 6 }}>
      <select name={`from${suffix}`} aria-label="시작 시각" defaultValue={from} style={{ width: 'auto' }}>{ticks.slice(0, -1).map((t) => <option key={t}>{t}</option>)}</select>
      ~
      <select name={`to${suffix}`} aria-label="끝 시각" defaultValue={to} style={{ width: 'auto' }}>{ticks.slice(1).map((t) => <option key={t}>{t}</option>)}</select>
    </span>
  );
}

export function UntilSelect({ options, until = '' }: { options: string[]; until?: string }) {
  return (
    <select name="until" aria-label="기간" defaultValue={until} style={{ width: 'auto' }}>
      <option value="">계속</option>
      {(until && !options.includes(until) ? [until, ...options] : options).map((d) => <option key={d} value={d}>{untilText(d)}</option>)}
    </select>
  );
}
