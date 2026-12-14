import pymupdf


def pymupdf_rect(*a):
    return pymupdf.Rect(*a)


"""문항을 '글자 + 선그림'으로: 문장 줄은 글자로, 그림이 있는 띠는 SVG로 다시 그림."""
import re, io, base64
from PIL import Image

MAGC = (1.0, 0.0, 1.0)
CTRL = re.compile(r'[\x00-\x1f-​-‍]')
BADGE = {'시험에', '꼭', '나오는', '틀리는', '잘', '문제', '풀이'}


def rgb(c):
    if c is None:
        return 'none'
    return '#%02x%02x%02x' % tuple(max(0, min(255, round(v * 255))) for v in c[:3])


def is_teacher(d):
    return any(c and tuple(round(v, 2) for v in c[:3]) == MAGC for c in (d.get('color'), d.get('fill')))


BADGE_RECTS = []


def is_badge_fill(d):
    r = d['rect']
    if r.height > 24 or r.width > 140:
        return False
    for c in (d.get('fill'), d.get('color')):
        if c and abs(c[0]) < 0.05 and 0.6 < c[1] < 0.75 and 0.88 < c[2] < 0.98:  # 풀이 배지 하늘색
            return True
    return any(r.x0 - 3 <= (b[0] + b[2]) / 2 <= r.x1 + 3 and r.y0 - 3 <= (b[1] + b[3]) / 2 <= r.y1 + 3 for b in BADGE_RECTS)


def within(r, x0, x1, y0, y1, tol=4):
    return r.x0 >= x0 - tol and r.x1 <= x1 + tol and r.y0 >= y0 - tol and r.y1 <= y1 + tol and not (r.width < 1.5 and r.height > 200)


def classify(drawings, images, x0, x1, y0, y1, blanks):
    """영역 안 그림 요소를 나눔: 작은 네모(빈칸/□), 회색 틀, 그림."""
    small, frames, graphics, used = [], [], [], []
    inside = lambda r: within(r, x0, x1, y0, y1)
    for d in drawings:
        r = d['rect']
        if not inside(r) or is_teacher(d) or is_badge_fill(d):
            continue
        if r.width < 2 and r.height < 2:
            continue
        col = d.get('color')
        if r.height < 1.5 and r.width > 150:  # 서술형 쓰는 줄
            continue
        if col and r.height < 1.5 and col[0] > 0.8 and col[1] < 0.2:  # 분홍 밑줄(강조)
            continue
        if 9 <= r.height <= 30 and 9 <= r.width <= 90 and not d.get('fill') and col and max(col[:3]) < 0.4:
            small.append(r)
            used.append(d)
            continue
        if col and r.width > 100 and r.height > 18 and all(0.6 < v < 0.85 for v in col[:3]) and not d.get('fill'):
            frames.append(r)
            used.append(d)
            continue
        if r.width < 8 and r.height < 20:  # 괄호·점 같은 작은 장식은 띠를 만들지 않음
            continue
        graphics.append(r)
        used.append(d)
    imgs = [r for r in images if inside(r) and (r.width > 26 or r.height > 26)]
    return small, frames, graphics + imgs, imgs


def path_d(d):
    out, cur = [], None

    def mv(pt):
        nonlocal cur
        if cur is None or abs(cur[0] - pt.x) > 0.01 or abs(cur[1] - pt.y) > 0.01:
            out.append(f'M{pt.x:.2f} {pt.y:.2f}')

    for it in d['items']:
        k = it[0]
        if k == 'l':
            mv(it[1]); out.append(f'L{it[2].x:.2f} {it[2].y:.2f}'); cur = (it[2].x, it[2].y)
        elif k == 'c':
            mv(it[1]); out.append(f'C{it[2].x:.2f} {it[2].y:.2f} {it[3].x:.2f} {it[3].y:.2f} {it[4].x:.2f} {it[4].y:.2f}'); cur = (it[4].x, it[4].y)
        elif k == 're':
            r = it[1]
            out.append(f'M{r.x0:.2f} {r.y0:.2f}H{r.x1:.2f}V{r.y1:.2f}H{r.x0:.2f}Z'); cur = None
        elif k == 'qu':
            q = it[1]
            out.append(f'M{q.ul.x:.2f} {q.ul.y:.2f}L{q.ur.x:.2f} {q.ur.y:.2f}L{q.lr.x:.2f} {q.lr.y:.2f}L{q.ll.x:.2f} {q.ll.y:.2f}Z'); cur = None
    s = ''.join(out)
    if d.get('closePath'):
        s += 'Z'
    return s


def font_css(f):
    bold = 'Bold' in f or 'bold' in f or 'SB' in f or f.endswith('B')
    serif = 'Mj' in f or 'Myeong' in f
    fam = 'var(--doc-serif)' if serif else 'var(--doc-sans)'
    return fam, (700 if bold else 400)


def band_svg(bx0, by0, bx1, by1, drawings, img_rects, clean, S, texts, norm=None):
    w, h = bx1 - bx0, by1 - by0
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{bx0:.1f} {by0:.1f} {w:.1f} {h:.1f}">']
    for r in img_rects:  # 삽화는 깨끗한 래스터를 잘라 넣음
        crop = clean[int(r.y0 * S):int(r.y1 * S), int(r.x0 * S):int(r.x1 * S)]
        if crop.size == 0:
            continue
        buf = io.BytesIO()
        Image.fromarray(crop).save(buf, 'WEBP', quality=80)
        parts.append(f'<image x="{r.x0:.1f}" y="{r.y0:.1f}" width="{r.width:.1f}" height="{r.height:.1f}" href="data:image/webp;base64,{base64.b64encode(buf.getvalue()).decode()}"/>')
    for d in drawings:
        r = d['rect']
        if r.y1 < by0 - 1 or r.y0 > by1 + 1 or r.x1 < bx0 - 1 or r.x0 > bx1 + 1:
            continue
        pd = path_d(d)
        if not pd:
            continue
        attrs = [f'd="{pd}"']
        fill = d.get('fill')
        attrs.append(f'fill="{rgb(fill)}"' if fill else 'fill="none"')
        if fill and d.get('fill_opacity', 1) < 1:
            attrs.append(f'fill-opacity="{d["fill_opacity"]:.2f}"')
        if d.get('even_odd'):
            attrs.append('fill-rule="evenodd"')
        col = d.get('color')
        if col and d.get('type') in ('s', 'fs'):
            attrs.append(f'stroke="{rgb(col)}" stroke-width="{(d.get("width") or 1):.2f}"')
            if d.get('stroke_opacity', 1) < 1:
                attrs.append(f'stroke-opacity="{d["stroke_opacity"]:.2f}"')
            lc = d.get('lineCap')
            if lc and max(lc) == 1:
                attrs.append('stroke-linecap="round"')
            if d.get('dashes') and d['dashes'] not in ('[] 0', '[ ] 0'):
                m = re.findall(r'[\d.]+', d['dashes'].split(']')[0])
                if m:
                    attrs.append(f'stroke-dasharray="{" ".join(m)}"')
        parts.append(f'<path {" ".join(attrs)}/>')
    def col(c):
        return rgb([((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255])

    def esc(t):
        return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

    for ln in texts:
        for tx0, tx1, tk in line_tokens(ln):
            font, size, color, oy = tk['m']
            if norm and 0.55 * norm <= size <= 1.8 * norm:  # 글자 크기를 한 가지로
                size = norm
            fam, wt = font_css(font)
            base = f'font-family="{fam}" font-weight="{wt}" fill="{col(color)}"'
            if 'f' in tk:
                cx = (tx0 + tx1) / 2; bar = oy - 0.33 * size; fs = size * 0.8
                parts.append(f'<text x="{cx:.1f}" y="{bar - 0.14 * size:.1f}" font-size="{fs:.1f}" text-anchor="middle" {base}>{esc(tk["f"][0])}</text>')
                parts.append(f'<path d="M{tx0 + 1:.1f} {bar:.1f}H{tx1 - 1:.1f}" stroke="{col(color)}" stroke-width="{size * 0.05:.2f}"/>')
                parts.append(f'<text x="{cx:.1f}" y="{bar + 0.62 * size:.1f}" font-size="{fs:.1f}" text-anchor="middle" {base}>{esc(tk["f"][1])}</text>')
                continue
            t = esc(tk['s'].strip())
            if not t:
                continue
            bw = tx1 - tx0
            tl = f' textLength="{bw:.1f}" lengthAdjust="spacingAndGlyphs"' if len(t) > 1 and bw > 4 else ''
            parts.append(f'<text x="{tx0:.1f}" y="{oy:.1f}" font-size="{size:.1f}" {base}{tl}>{t}</text>')
    parts.append('</svg>')
    return ''.join(parts)


def line_tokens(items):
    """줄의 글자를 토큰으로. 분수 글꼴의 '/'는 위아래 분수로 묶음."""
    if not any('bunsun' in it['font'] and it['t'] == '/' for it in items):
        return [(it['bbox'][0], it['bbox'][2], {'s': it['t'], 'm': (it['font'], it['size'], it['color'], it['oy'])}) for it in items]
    chars = []
    for it in sorted(items, key=lambda it: it.get('k', 0)):
        for c, ox, cw in it.get('chars', [(it['t'], it['bbox'][0], it['bbox'][2] - it['bbox'][0])]):
            chars.append([CTRL.sub('', c), ox, cw, it['font'], (it['font'], it['size'], it['color'], it['oy'])])
    toks, i = [], 0
    out = []  # (x0, x1, token)
    while i < len(chars):
        c, ox, cw, f, m = chars[i]
        if c == '/' and 'bunsun' in f:
            num = []
            while out and 's' in out[-1][2] and out[-1][0] >= ox - 0.6:
                num.insert(0, out.pop()[2]['s'])
            den, j = [], i + 1
            while j < len(chars) and ox - 0.6 <= chars[j][1] < ox + cw - 0.6 and chars[j][0] != '/':
                den.append(chars[j][0]); j += 1
            out.append((ox, ox + cw, {'f': [''.join(num).strip(), ''.join(den).strip()], 'm': m}))
            i = j
            continue
        out.append((ox, ox + cw, {'s': c, 'm': m}))
        i += 1
    # 이웃 글자 합치기
    for x0, x1, tk in out:
        if toks and 's' in tk and 's' in toks[-1][2] and x0 - toks[-1][1] < 2.2:
            toks[-1] = (toks[-1][0], x1, {'s': toks[-1][2]['s'] + tk['s'], 'm': toks[-1][2]['m']})
        else:
            toks.append((x0, x1, tk))
    return toks


def ends_sentence(b):
    t = b['tokens'][-1] if b['tokens'] else {}
    return 's' in t and bool(re.search(r'[.?!)]\s*$', t['s']))


def starts_item(b):
    t = b['tokens'][0] if b['tokens'] else {}
    return 's' in t and bool(re.match(r'\s*[•·①-⑳㉠-㉭\-]', t['s']))


def line_box(l):
    top = min(s['oy'] - s['size'] * 0.85 for s in l['items'])
    bot = max(s['oy'] + s['size'] * 0.25 for s in l['items'])
    return top, bot


def build(body, blanks, drawings, images, x0, x1, y0, y1, clean, S, lines_of, extra_graphic=(), points=()):
    """body: 문항 영역의 본문 글자(선생님 색 제외). blanks: blanks_from 결과(정답 칸, pt 좌표).
    반환: (doc 블록 목록, 빈칸별 위치, svg 목록)"""
    BADGE_RECTS[:] = [b['bbox'] for b in body if b['t'].strip() in BADGE or 'Namoogulrim' in b['font'] or 'Hayanbunpil' in b['font']]
    body = [dict(s, t=CTRL.sub('', s.get('raw', s['t'])).replace('\u2006', ' ').replace('^2', '²').replace('^3', '³')) for s in body]
    body = [s for s in body if 'Namoogulrim' not in s['font'] and 'Hayanbunpil' not in s['font'] and s['size'] >= 7.5]
    body = [s for s in body if s['t'].strip() and not (s['size'] < 9 and s['t'].strip() in BADGE) and s['t'].strip() not in ('풀이', '풀이|')]
    small, frames, graphics, img_rects = classify(drawings, images, x0, x1, y0, y1, blanks)
    graphics = graphics + list(extra_graphic) + [pymupdf.Rect(px - 3, py - 3, px + 3, py + 3) for px, py in points]
    lines = lines_of(body)
    for l in lines:
        l['top'], l['bot'] = line_box(l)

    def overlaps(a0, a1, b0, b1, pad=1.5):
        return a0 < b1 + pad and b0 < a1 + pad

    # 줄 하나가 그림과 겹치면 그 줄은 그림 띠로
    gline = []
    for l in lines:
        g = any(overlaps(l['top'], l['bot'], r.y0, r.y1) and overlaps(l['items'][0]['bbox'][0], l['items'][-1]['bbox'][2], r.x0, r.x1, 30) for r in graphics)
        gline.append(g)
    # 띠 만들기: 그림 사각형 + 그림 줄
    spans_y = [(r.y0, r.y1) for r in graphics] + [(l['top'], l['bot']) for l, g in zip(lines, gline) if g]
    spans_y.sort()
    bands = []
    for a, b in spans_y:
        if bands and a <= bands[-1][1] + 3:
            bands[-1][1] = max(bands[-1][1], b)
        else:
            bands.append([a, b])
    # 띠에 걸친 줄은 모두 띠로
    changed = True
    while changed:
        changed = False
        for l, g in zip(lines, gline):
            for bd in bands:
                if overlaps(l['top'], l['bot'], bd[0], bd[1], 0) and not (bd[0] <= l['top'] and l['bot'] <= bd[1]):
                    bd[0] = min(bd[0], l['top']); bd[1] = max(bd[1], l['bot']); changed = True
        bands.sort()
        merged = []
        for bd in bands:
            if merged and bd[0] <= merged[-1][1] + 3:
                merged[-1][1] = max(merged[-1][1], bd[1])
            else:
                merged.append(bd)
        if len(merged) != len(bands):
            changed = True
        bands = merged

    for fr in frames:
        for bd in bands:
            if overlaps(fr.y0, fr.y1, bd[0], bd[1], 0):
                bd[0] = min(bd[0], fr.y0); bd[1] = max(bd[1], fr.y1)
    bands.sort()
    _m = []
    for bd in bands:
        if _m and bd[0] <= _m[-1][1] + 3:
            _m[-1][1] = max(_m[-1][1], bd[1])
        else:
            _m.append(bd)
    bands = _m

    def in_band(y):
        for k, bd in enumerate(bands):
            if bd[0] - 2 <= y <= bd[1] + 2:
                return k
        return None

    blank_pos = [None] * len(blanks)
    point_pos = [None] * len(points)
    blocks = []  # (y, block)
    # 그림 띠
    svgs = []
    for k, (a, b) in enumerate(bands):
        a -= 4; b += 4
        texts = [[s for s in l['items'] if a <= s['oy'] <= b + 2] for l in lines]
        texts = [t for t in texts if t]
        flat = [s for t in texts for s in t]
        xs = [r.x0 for r in graphics if overlaps(r.y0, r.y1, a, b, 0)] + [s['bbox'][0] for s in flat]
        xe = [r.x1 for r in graphics if overlaps(r.y0, r.y1, a, b, 0)] + [s['bbox'][2] for s in flat]
        bx0 = max(x0, min(xs) - 6) if xs else x0
        bx1 = min(x1 + 6, max(xe) + 6) if xe else x1
        bb = []
        for i, bl in enumerate(blanks):
            cy = (bl['y0'] + bl['y1']) / 2
            if a <= cy <= b:
                box = next((r for r in small if r.x0 - 2 <= (bl['x0'] + bl['x1']) / 2 <= r.x1 + 2 and r.y0 - 2 <= cy <= r.y1 + 2), None)
                if box is not None:
                    rx0, ry0, rx1, ry1 = box.x0, box.y0, box.x1, box.y1
                else:
                    cx = (bl['x0'] + bl['x1']) / 2
                    half = max((bl['x1'] - bl['x0']) / 2 + 4, 12)
                    rx0, rx1, ry0, ry1 = cx - half, cx + half, bl['y0'] - 2, bl['y1'] + 2
                bx0 = min(bx0, rx0 - 2); bx1 = max(bx1, rx1 + 2)
                bb.append((i, rx0, ry0, rx1, ry1))
        drawn = [d for d in drawings if not is_teacher(d) and not is_badge_fill(d)
                 and within(d['rect'], x0, x1, y0, y1) and a - 1 <= (d['rect'].y0 + d['rect'].y1) / 2 <= b + 1
                 and not (d['rect'].height < 1.5 and d['rect'].width > 150)]
        imgs = [r for r in img_rects if overlaps(r.y0, r.y1, a, b, 0)]
        sizes = sorted(s_['size'] for s_ in flat if s_['size'] >= 8)
        norm = sizes[len(sizes) // 2] if sizes else None
        svg = band_svg(bx0, a, bx1, b, drawn, imgs, clean, S, texts, norm)
        if len(svg) > 120000:  # 선이 너무 많은 그림은 깨끗한 사진으로
            svg = band_svg(bx0, a, bx1, b, [], [pymupdf_rect(bx0, a, bx1, b)], clean, S, [])
        W, H = bx1 - bx0, b - a
        for i, rx0, ry0, rx1, ry1 in bb:
            blank_pos[i] = {'band': len(svgs), 'x': round((rx0 - bx0) / W * 100, 2), 'y': round((ry0 - a) / H * 100, 2),
                            'w': round((rx1 - rx0) / W * 100, 2), 'h': round((ry1 - ry0) / H * 100, 2)}
        for k2, (px, py) in enumerate(points):
            if a <= py <= b:
                point_pos[k2] = {'band': len(svgs), 'x': round((px - bx0) / W * 100, 2), 'y': round((py - a) / H * 100, 2)}
        blocks.append((a, {'t': 'svg', 'i': len(svgs), 'ratio': round(W / H, 4), 'wpt': round(W, 1), 'fs': round(norm or 12.9, 1),
                           'left': round((bx0 - x0) / (x1 - x0) * 100, 2)}))
        svgs.append(svg)
    # 글자 줄
    for l, g in zip(lines, gline):
        if in_band((l['top'] + l['bot']) / 2) is not None:
            continue
        toks = line_tokens(l['items'])
        l['endx'] = max(s['bbox'][2] for s in l['items'])
        l['endsp'] = l['items'][-1]['t'].endswith(' ')
        for i, bl in enumerate(blanks):
            if blank_pos[i] is None and abs(bl['oy'] - l['oy']) < 8:
                toks.append((bl['x0'], bl['x1'], {'b': i}))
                blank_pos[i] = {'inline': True}
        for r in small:
            if abs((r.y0 + r.y1) / 2 - (l['top'] + l['bot']) / 2) < 8:
                if not any('b' in t[2] and t[0] < r.x1 and r.x0 < t[1] for t in toks):
                    toks.append((r.x0, r.x1, {'box': 1}))
        toks.sort(key=lambda t: t[0])
        out, last = [], None
        for tx0, tx1, tk in toks:
            if last is not None:
                gap = tx0 - last
                if gap > 18:
                    out.append({'gap': round(min(gap, 120) / 12, 1)})
                elif gap > 2.2 and not ('s' in tk and tk['s'].startswith(' ')) and not (out and 's' in out[-1] and out[-1]['s'].endswith(' ')):
                    out.append({'s': ' '})
            if 's' in tk and out and 's' in out[-1]:
                out[-1]['s'] += tk['s']
            else:
                out.append(dict(tk))
            last = tx1
        for t in out:
            t.pop('m', None)
            if 's' in t:
                t['s'] = re.sub(r'\s+', ' ', t['s'])
        fr = next((k for k, r in enumerate(frames) if r.y0 - 2 <= l['top'] and l['bot'] <= r.y1 + 2), None)
        indent = min(t[0] for t in toks) - x0
        blocks.append((l['top'], {'t': 'line', 'tokens': out, 'frame': fr, 'wrap': l['endx'] > x1 - 30 - (0 if fr is None else x1 - frames[fr].x1), 'sp': l['endsp'],
                                  'indent': (lambda v: v if v >= 4 else 0)(round(max(0, indent - (frames[fr].x0 - x0 + 8 if fr is not None else 40)) / (x1 - x0) * 100, 1)),
                                  'right': (l['items'][0]['bbox'][0] - x0) > (x1 - x0) * 0.45 and len(out) <= 5}))
    blocks.sort(key=lambda b: b[0])
    merged_b = []
    for y, b in blocks:
        if merged_b and b['t'] == 'line' and merged_b[-1][1]['t'] == 'line' and merged_b[-1][1].get('wrap') and merged_b[-1][1]['frame'] == b['frame'] and not starts_item(b) and not ends_sentence(merged_b[-1][1]):
            prev = merged_b[-1][1]
            if not prev.get('sp'):
                # 줄바꿈이 낱말 가운데였으면 붙이고, 아니면 띄움 (원문 끝 공백으로 판단)
                pass
            prev['tokens'] += ([] if not prev.get('sp') else []) + b['tokens']
            prev['sp'] = b.get('sp'); prev['wrap'] = b.get('wrap')
        else:
            merged_b.append((y, b))
    blocks = merged_b
    for _, b in blocks:
        b.pop('wrap', None); b.pop('sp', None)
    # 같은 틀 안 줄들을 묶기
    doc = []
    for _, b in blocks:
        if b['t'] == 'line' and b['frame'] is not None and doc and doc[-1]['t'] == 'frame' and doc[-1]['k'] == b['frame']:
            doc[-1]['lines'].append(b)
        elif b['t'] == 'line' and b['frame'] is not None:
            doc.append({'t': 'frame', 'k': b['frame'], 'lines': [b]})
        else:
            doc.append(b)
    for b in doc:
        b.pop('k', None)
        for l in b.get('lines', []):
            l.pop('frame', None)
        b.pop('frame', None)
    return doc, blank_pos, svgs, point_pos
