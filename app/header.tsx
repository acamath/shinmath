import Link from 'next/link';

export default function Header({ children, home = '/' }: { children?: React.ReactNode; home?: string }) {
  return (
    <header className="topbar">
      <Link href={home} className="brand" aria-label="신수학 Shin Mathematics 처음으로">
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

/** 페이지 맨 아래 오른쪽 '처음으로' 버튼 */
export function HomeFoot({ home = '/' }: { home?: string }) {
  return <p className="home-foot no-print"><Link href={home} className="back-home">처음으로</Link></p>;
}
