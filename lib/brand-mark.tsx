// 앱 아이콘: 남색 바탕에 √S (Shin) 모양
export function BrandMark({ px }: { px: number }) {
  return (
    <div
      style={{
        width: px,
        height: px,
        background: '#1f3a5f',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#f7f5f0',
        fontSize: px * 0.5,
        fontWeight: 700,
        fontFamily: 'serif',
        letterSpacing: -px * 0.02,
      }}
    >
      <span style={{ color: '#f2b84b' }}>√</span>
      <span>S</span>
    </div>
  );
}
