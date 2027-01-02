'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from '../login/actions';

const INBOX = '/admin/inquiries';
// 숙제 지정(/admin/assign), 문항(/admin/problems), 문제 DB(/admin/db)는 원장님이 나중에 고쳐서 넣기로 해 메뉴에서만 뺌. 화면과 자료는 그대로 있음
const GROUPS = [
  { name: '학생 관리', items: [
    { href: '/admin', label: '학생 · 시간표' },
    { href: '/admin/students', label: '문제풀이 학생' },
    { href: '/admin/stats', label: '통계' },
  ] },
  { name: '상담', items: [
    { href: INBOX, label: '상담 신청' },
    { href: '/admin/calendar', label: '상담 예약' },
    { href: '/admin/qr', label: 'QR' },
  ] },
  { name: '수업', items: [
    { href: '/admin/enroll', label: '정규수업' },
    { href: '/admin/free', label: '무료수업' },
    { href: '/admin/schedule', label: '시간표·수강료' },
    { href: '/admin/books', label: '문제집 수준표' },
  ] },
];

/** 개인 페이지는 첫 화면에, 상담 상세·휴지통은 '상담 신청'에 속한 화면 */
function isCurrent(href: string, path: string) {
  if (href === '/admin') return path === '/admin' || /^\/admin\/cards(\/|$)/.test(path);
  if (href === INBOX && path.startsWith('/admin/trash')) return true;
  return path === href || path.startsWith(`${href}/`);
}

/** 관리자 메뉴: 넓은 화면은 왼쪽 박스(분류 모두 펼침), 좁은 화면은 메뉴와 분류를 눌러 펼치는 아코디언 */
export default function AdminNav({ newCount }: { newCount: number }) {
  const path = usePathname();
  const currentGroup = GROUPS.find((g) => g.items.some((m) => isCurrent(m.href, path)));
  const current = currentGroup?.items.find((m) => isCurrent(m.href, path));
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<string | undefined>();
  const badge = newCount ? <span className="badge new">{newCount}</span> : null;
  const toggleMenu = () => {
    setGroup(currentGroup?.name); // 열 때 지금 화면이 속한 분류를 펼쳐 둠
    setOpen(!open);
  };
  return (
    <nav className={`admin-nav no-print${open ? ' open' : ''}`} aria-label="관리자 메뉴">
      <button type="button" className="admin-nav-bar" aria-expanded={open} aria-controls="admin-menu" onClick={toggleMenu}>
        <span>{current?.label ?? '메뉴'}</span>
        {current?.href === INBOX ? badge : null}
        <i aria-hidden="true" />
      </button>
      <div id="admin-menu" className="admin-nav-list">
        {GROUPS.map((g, i) => {
          const on = group === g.name;
          return (
            <section key={g.name} className={on ? 'on' : undefined}>
              <h2>
                <span className="admin-nav-name">{g.name}</span>
                <button type="button" className="admin-nav-bar" aria-expanded={on} aria-controls={`admin-menu-${i}`} onClick={() => setGroup(on ? undefined : g.name)}>
                  {g.name}
                  <i aria-hidden="true" />
                </button>
              </h2>
              <div id={`admin-menu-${i}`} className="admin-nav-items">
                {g.items.map((m) => (
                  <Link key={m.href} href={m.href} aria-current={m === current ? 'page' : undefined} onClick={() => setOpen(false)}>
                    {m.label}
                    {m.href === INBOX ? badge : null}
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
        <form action={signOut}><button className="admin-nav-out">로그아웃</button></form>
      </div>
    </nav>
  );
}
