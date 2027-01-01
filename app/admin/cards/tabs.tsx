'use client';
import { useState, type ReactNode } from 'react';

/** 학생 이름 탭: 누른 학생의 정리표만 보임. 나머지는 숨겨만 두어 고치던 글이 남음 */
export default function CardTabs({ items, label = '학생', initial }: { initial?: string; items: { key: string; name: string; grade: string | null; card: ReactNode }[]; label?: string }) {
  const [sel, setSel] = useState(initial ?? items[0]?.key);
  const cur = items.some((x) => x.key === sel) ? sel : items[0]?.key;
  return (
    <>
      <div className="name-tabs no-print" role="tablist" aria-label={label}>
        {items.map((x) => (
          <button key={x.key} type="button" role="tab" aria-selected={x.key === cur} onClick={() => setSel(x.key)}>
            {x.name}{x.grade && <small>{x.grade}</small>}
          </button>
        ))}
      </div>
      {items.map((x) => <div key={x.key} role="tabpanel" hidden={x.key !== cur}>{x.card}</div>)}
    </>
  );
}
