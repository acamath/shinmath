// 앱 아이콘: 남색 바탕에 √S (Shin) 모양
export function BrandMark({ px }: { px: number }) {
  return (
    <div
      style={{
        width: px,
        height: px,
        background: '#4a2391',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#faf9fc',
        fontSize: px * 0.5,
        fontWeight: 700,
        fontFamily: 'serif',
        letterSpacing: -px * 0.02,
      }}
    >
      <span style={{ color: '#c9ee4a' }}>√</span>
      <span>S</span>
    </div>
  );
}
