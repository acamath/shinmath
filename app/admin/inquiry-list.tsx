'use client';
import Link from 'next/link';
import { useState } from 'react';
import { deleteInquiries } from './inquiries/[id]/actions';

export type InquiryRow = { id: string; created: string; student_name: string; grade: string; parent_phone: string; school: string; status: string };

export default function InquiryList({ rows }: { rows: InquiryRow[] }) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const toggle = (id: string) => {
    const next = new Set(sel);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSel(next);
  };
  const all = rows.length > 0 && sel.size === rows.length;
  const toggleAll = () => setSel(all ? new Set() : new Set(rows.map((r) => r.id)));

  return (
    <form
      action={async (fd) => {
        await deleteInquiries(fd);
        setSel(new Set());
      }}
      onSubmit={(e) => {
        if (!confirm(`선택한 ${sel.size}건을 삭제할까요? 되돌릴 수 없습니다.`)) e.preventDefault();
      }}
    >
      {[...sel].map((id) => (
        <input key={id} type="hidden" name="id" value={id} />
      ))}
      <div className="bulk">
        <label className="check-all">
          <input type="checkbox" checked={all} onChange={toggleAll} /> 전체 선택
        </label>
        <button className="btn ghost small danger" disabled={sel.size === 0}>
          선택 삭제{sel.size ? ` (${sel.size})` : ''}
        </button>
      </div>

      <table className="table responsive">
        <thead>
          <tr>
            <th className="chk"><input type="checkbox" checked={all} onChange={toggleAll} aria-label="전체 선택" /></th>
            <th>접수</th><th>학생</th><th>2027 학년</th><th>연락처</th><th>학교</th><th>상태</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={sel.has(r.id) ? 'picked' : ''}>
              <td className="chk"><input type="checkbox" checked={sel.has(r.id)} onChange={() => toggle(r.id)} aria-label={`${r.student_name} 선택`} /></td>
              <td>{r.created}</td>
              <td><Link href={`/admin/inquiries/${r.id}`}>{r.student_name}</Link></td>
              <td>{r.grade}</td>
              <td><a href={`tel:${r.parent_phone}`}>{r.parent_phone}</a></td>
              <td>{r.school}</td>
              <td><span className={`badge ${r.status === '신규' ? 'new' : ''}`}>{r.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mobile-list">
        {rows.map((r) => (
          <div key={r.id} className={`card pick-card${sel.has(r.id) ? ' picked' : ''}`}>
            <input type="checkbox" checked={sel.has(r.id)} onChange={() => toggle(r.id)} aria-label={`${r.student_name} 선택`} />
            <Link href={`/admin/inquiries/${r.id}`}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h2>{r.student_name} · {r.grade}</h2>
                <span className={`badge ${r.status === '신규' ? 'new' : ''}`}>{r.status}</span>
              </div>
              <p>{r.created} · {r.parent_phone}</p>
            </Link>
          </div>
        ))}
      </div>
    </form>
  );
}
