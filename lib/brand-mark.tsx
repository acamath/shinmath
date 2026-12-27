// 앱 아이콘: 보라 바탕에 √S (Shin) 모양. 관리자용은 라임 바탕에 보라 글자
export function BrandMark({ px, admin }: { px: number; admin?: boolean }) {
  return (
    <div
      style={{
        width: px,
        height: px,
        background: admin ? '#c9ee4a' : '#4a2391',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: admin ? '#4a2391' : '#faf9fc',
        fontSize: px * 0.5,
        fontWeight: 700,
        fontFamily: 'serif',
        letterSpacing: -px * 0.02,
      }}
    >
      <span style={{ color: admin ? '#4a2391' : '#c9ee4a' }}>√</span>
      <span>S</span>
    </div>
  );
}
