import Link from 'next/link';

export default function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="topbar">
      <Link href="/" className="brand">
        <strong>신수학</strong>
        <small>Shin Mathematics</small>
      </Link>
      {children}
    </header>
  );
}
