'use client';
export default function ConfirmButton({ message }: { message: string }) {
  return <button className="btn ghost small del" onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>예약 취소</button>;
}
