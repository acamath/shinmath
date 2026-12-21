def freq_poly(pts, x0=7, x1=26, ymax=0.3, ystep=0.1, yminor=0.02, xlabels=range(10, 25, 2), ux=7.6, uy=360.0, xunit='(°C)', yunit='(상대도수)', color='#e8736f'):
    L, T, B = 30, 22, 22
    W = (x1 - x0) * ux; H = ymax * uy
    X = lambda x: L + (x - x0) * ux
    Y = lambda y: T + H - y * uy
    f = 'font-family="KaTeX_Main" font-size="9"'
    s = []
    k = 0
    while k * yminor <= ymax + 1e-9:
        y = k * yminor; maj = abs(y / ystep - round(y / ystep)) < 1e-6
        s.append(f'<line x1="{X(x0)}" x2="{X(x1)}" y1="{Y(y):.1f}" y2="{Y(y):.1f}" stroke="{"#888" if maj else "#ddd"}" stroke-width="{0.7 if maj else 0.4}"/>')
        if maj and y > 0: s.append(f'<text x="{X(x0) - 4}" y="{Y(y) + 3.5:.1f}" text-anchor="end" {f}>{y:.1f}</text>')
        k += 1
    for x in range(x0 + 1, x1 + 1):
        s.append(f'<line x1="{X(x)}" x2="{X(x)}" y1="{Y(0)}" y2="{Y(ymax)}" stroke="#ddd" stroke-width="0.4"/>')
    s.append(f'<line x1="{X(x0)}" x2="{X(x0)}" y1="{Y(0)}" y2="{Y(ymax) - 6}" stroke="#333" stroke-width="0.9"/>')
    s.append(f'<line x1="{X(x0)}" x2="{X(x1) + 4}" y1="{Y(0)}" y2="{Y(0)}" stroke="#333" stroke-width="0.9"/>')
    # 물결 표시(축 생략)
    bx = X(x0) + ux * 0.9
    s.append(f'<rect x="{bx - 3}" y="{Y(0) - 3}" width="6" height="6" fill="white"/>')
    for dx in (-1.6, 1.6):
        s.append(f'<path d="M{bx + dx - 2.2},{Y(0) + 3} q1.1,-3 2.2,-3 t2.2,-3" transform="translate(-1,0)" fill="none" stroke="#333" stroke-width="0.7"/>')
    s.append(f'<text x="{X(x0) - 4}" y="{Y(0) + 3.5}" text-anchor="end" {f}>0</text>')
    for x in xlabels:
        s.append(f'<text x="{X(x)}" y="{Y(0) + 13}" text-anchor="middle" {f}>{x}</text>')
    s.append(f'<text x="{X(x1) + 3}" y="{Y(0) + 13}" text-anchor="start" font-family="Pretendard" font-size="9">{xunit}</text>')
    s.append(f'<text x="{X(x0)}" y="{T - 10}" text-anchor="middle" font-family="Pretendard" font-size="9">{yunit}</text>')
    s.append('<polyline points="' + ' '.join(f'{X(x):.1f},{Y(y):.1f}' for x, y in pts) + f'" fill="none" stroke="{color}" stroke-width="1.3"/>')
    for x, y in pts: s.append(f'<circle cx="{X(x):.1f}" cy="{Y(y):.1f}" r="1.9" fill="#222"/>')
    w = L + W + 36; h = T + H + B
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}pt" height="{h}pt" viewBox="0 0 {w} {h}">' + ''.join(s) + '</svg>'

def line_graph(pts, xmax, xstep, xlab, ymax, ystep, ylab, xu, yu, ux=1.9, uy=9.0, color='#d63aa0'):
    L, T, B, R = 30, 28, 24, 60
    W = xmax * ux; H = ymax * uy
    X = lambda x: L + x * ux
    Y = lambda y: T + H - y * uy
    f = 'font-family="KaTeX_Main" font-size="10.5"'
    s = []
    x = xstep
    while x <= xmax + 1e-9:
        s.append(f'<line x1="{X(x):.1f}" x2="{X(x):.1f}" y1="{Y(0)}" y2="{Y(ymax)}" stroke="#ccc" stroke-width="0.5"/>'); x += xstep
    y = ystep
    while y <= ymax + 1e-9:
        s.append(f'<line x1="{X(0)}" x2="{X(xmax)}" y1="{Y(y):.1f}" y2="{Y(y):.1f}" stroke="#ccc" stroke-width="0.5"/>'); y += ystep
    s.append(f'<line x1="{X(0)}" x2="{X(0)}" y1="{Y(0)}" y2="{Y(ymax) - 8}" stroke="#333" stroke-width="0.9"/>')
    s.append(f'<line x1="{X(0)}" x2="{X(xmax) + 8}" y1="{Y(0)}" y2="{Y(0)}" stroke="#333" stroke-width="0.9"/>')
    for v in xlab: s.append(f'<text x="{X(v):.1f}" y="{Y(0) + 12}" text-anchor="middle" {f}>{v}</text>')
    for v in ylab: s.append(f'<text x="{X(0) - 4}" y="{Y(v) + 3:.1f}" text-anchor="end" {f}>{v}</text>')
    s.append(f'<text x="{X(0) - 4}" y="{Y(0) + 12}" text-anchor="end" {f}>O</text>')
    s.append(f'<text x="{X(xmax) + 10}" y="{Y(0) + 3}" font-family="Pretendard" font-size="10">{xu}</text>')
    s.append(f'<text x="{X(0)}" y="{T - 12}" text-anchor="middle" font-family="Pretendard" font-size="10">{yu}</text>')
    s.append('<polyline points="' + ' '.join(f'{X(a):.1f},{Y(b):.1f}' for a, b in pts) + f'" fill="none" stroke="{color}" stroke-width="1.4"/>')
    w = L + W + R; h = T + H + B
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}pt" height="{h}pt" viewBox="0 0 {w} {h}">' + ''.join(s) + '</svg>'

def pie(parts, r=58, fs=10.5):
    # parts: [(이름, 비율, 색, 글자(None=밖에), 밖 글자 위치 dx,dy)]
    import math
    cx, cy = 125, 80; a = -90.0; s = []
    for name, p, col, lab, out in parts:
        b = a + p * 360
        x1, y1 = cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))
        x2, y2 = cx + r * math.cos(math.radians(b)), cy + r * math.sin(math.radians(b))
        s.append(f'<path d="M{cx},{cy} L{x1:.1f},{y1:.1f} A{r},{r} 0 {1 if p > .5 else 0},1 {x2:.1f},{y2:.1f} Z" fill="{col}" stroke="#666" stroke-width="0.6"/>')
        m = math.radians((a + b) / 2)
        if lab:
            tx, ty = cx + r * .6 * math.cos(m), cy + r * .6 * math.sin(m)
            lines = lab.split('|')
            for k, t in enumerate(lines):
                s.append(f'<text x="{tx:.1f}" y="{ty + (k - (len(lines) - 1) / 2) * (fs + 2) + 3:.1f}" font-family="Pretendard" font-size="{fs}" text-anchor="middle">{t}</text>')
        else:
            px, py = cx + r * .75 * math.cos(m), cy + r * .75 * math.sin(m)
            ox, oy = cx + (r + 22) * math.cos(m) + out[0], cy + (r + 22) * math.sin(m) + out[1]
            s.append(f'<path d="M{ox + 14:.1f},{oy + 2:.1f} L{px:.1f},{py:.1f}" stroke="#555" stroke-width="0.6" fill="none"/>')
            lines = name.split('|')
            for k, t in enumerate(lines):
                s.append(f'<text x="{ox:.1f}" y="{oy + k * (fs + 2):.1f}" font-family="Pretendard" font-size="{fs}" text-anchor="middle">{t}</text>')
        a = b
    return '<svg xmlns="http://www.w3.org/2000/svg" width="230pt" height="160pt" viewBox="10 0 230 160">' + ''.join(s) + '</svg>'
