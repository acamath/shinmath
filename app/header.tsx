import Link from 'next/link';

export default function Header({ children, home }: { children?: React.ReactNode; home?: boolean }) {
  return (
    <header className="topbar">
      {home && <Link href="/" className="back-home no-print">처음으로</Link>}
      <Link href="/" className="brand" aria-label="신수학 Shin Mathematics 처음으로">
        <strong>신수학</strong>
        <small className="swap">
          <span className="a">Shin Mathematics</span>
          <span className="b" aria-hidden="true">New Mathematics</span>
        </small>
      </Link>
      {children}
    </header>
  );
}
