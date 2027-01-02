'use client';
import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';

/** 항목을 누르면 그 내용이 아래에 부드럽게 펼쳐지고, 다시 누르면 접힘. 한 번에 하나만 열림.
 *  param을 주면 연 항목을 주소에 적어, 개인 페이지에서 뒤로 와도 열려 있음 */
export default function Reveal({ items, label, className, param, initial }: { items: { key: string; label: ReactNode; node: ReactNode; disabled?: boolean }[]; label: string; className: string; param?: string; initial?: string }) {
  const query = useSearchParams();
  const [sel, setSel] = useState<string | null>(initial ?? null);
  const open = param ? query.get(param) : sel;
  const pick = (key: string) => {
    const next = open === key ? null : key;
    if (!param) return setSel(next);
    window.history.replaceState(null, '', next ? `?${new URLSearchParams({ [param]: next })}` : window.location.pathname);
  };
  return (
    <div className={className}>
      <div className="rv-tabs" role="group" aria-label={label}>
        {items.map((x) => <button key={x.key} type="button" disabled={x.disabled} aria-expanded={open === x.key} onClick={() => pick(x.key)}>{x.label}</button>)}
      </div>
      {items.filter((x) => !x.disabled).map((x) => (
        <div key={x.key} className="rv" data-open={open === x.key} inert={open !== x.key}>
          <div>{x.node}</div>
        </div>
      ))}
    </div>
  );
}
