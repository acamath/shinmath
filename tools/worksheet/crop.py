import pymupdf, numpy as np, re, glob
import lib
_docs = {}
def doc(key):
    if key not in _docs:
        fn = [f for f in glob.glob('/tmp/src/*.pdf') if key in f][0]
        _docs[key] = lib.open_clean(fn)
    return _docs[key]

def numspans(pg, fonts):
    out = []
    for b in pg.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                t = s['text'].strip()
                if t.isdigit() and any(s['font'].startswith(f) and abs(s['size'] - z) < 0.3 for f, z in fonts):
                    r = pymupdf.Rect(s['bbox'])
                    if not any(abs(r.y0 - o[1].y0) < 2 and abs(r.x0 - o[1].x0) < 2 for o in out):
                        out.append((int(t), r))
    return out

def ink_bottom(pg, clip, dpi=60):
    pix = pg.get_pixmap(dpi=dpi, clip=clip, colorspace=pymupdf.csGRAY)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.h, pix.w)
    rows = np.where((a < 200).sum(1) > 0)[0]
    if len(rows) == 0: return clip.y1
    return clip.y0 + (rows[-1] + 2) * 72 / dpi

def region(pg, n, spans, bottom_limit, two_col=None, pad=5, tag=4, rmargin=28, toppad=None):
    W = pg.rect.width
    r = dict(spans)[n]
    mid = W / 2
    if two_col is None:
        two_col = any(s.x0 > mid for _, s in spans) and any(s.x0 < mid for _, s in spans)
    left = r.x0 - pad
    if two_col and r.x0 < mid:
        right = mid - 7
    else:
        right = W - rmargin
    same = [s for _, s in spans if abs(s.x0 - r.x0) < 15 and s.y0 > r.y0 + 5]
    bot = min([s.y0 - tag for s in same] + [bottom_limit])
    clip = pymupdf.Rect(left, r.y0 - (pad if toppad is None else toppad), right, bot)
    clip.y1 = min(bot, ink_bottom(pg, clip) + 4)
    return clip

def seg_label(pg, x0=62, x1=104, top=45, bottom=None, dpi=72):
    """최상위S: 왼쪽 여백 'n-k' 라벨이 있는 줄에서 문제 시작"""
    H = pg.rect.height; W = pg.rect.width
    bottom = bottom or H - 60
    pix = pg.get_pixmap(dpi=dpi, colorspace=pymupdf.csGRAY)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.h, pix.w)
    s = dpi / 72
    band = a[:, int(x0*s):int(x1*s)]
    rows = (band < 215).sum(1) > 0
    starts = []
    y = int(top*s)
    while y < int(bottom*s):
        if rows[y]:
            y0 = y
            while y < len(rows) and rows[y]: y += 1
            if (y - y0) / s > 12: starts.append(y0 / s)
        y += 1
    out = []
    for i, y0 in enumerate(starts):
        y1 = starts[i+1] - 4 if i + 1 < len(starts) else bottom
        clip = pymupdf.Rect(x0 - 4, y0 - 5, W - 40, y1)
        clip.y1 = min(y1, ink_bottom(pg, clip) + 4)
        out.append(clip)
    return out

def seg_circles(pg, x0=30, x1=80, top=60, bottom=None, right=437, dpi=60, dark=False):
    """시매쓰 1031 스캔: 왼쪽 여백의 색 동그라미 번호에서 문제 시작"""
    H = pg.rect.height
    bottom = bottom or H - 50
    pix = pg.get_pixmap(dpi=dpi)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.h, pix.w, pix.n)[:, :, :3].astype(int)
    s = dpi / 72
    band = a[:, int(x0*s):int(x1*s)]
    sat = (band.max(2) < 150) if dark else ((band.max(2) - band.min(2)) > 60)
    rows = sat.sum(1) > (0 if dark else 3)
    starts = []; y = int(top*s)
    while y < int(bottom*s):
        if rows[y]:
            y0 = y
            while y < len(rows) and rows[y]: y += 1
            if (y - y0) / s > (8 if dark else 14): starts.append(y0 / s)
        y += 1
    out = []
    for i, y0 in enumerate(starts):
        y1 = starts[i+1] - 4 if i + 1 < len(starts) else bottom
        clip = pymupdf.Rect(x0 - 4, y0 - 6, right, y1)
        out.append(clip)
    return out

def ink_bottom_scan(pg, clip, dpi=60):
    pix = pg.get_pixmap(dpi=dpi, clip=clip, colorspace=pymupdf.csGRAY)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.h, pix.w)
    rows = np.where((a < 215).sum(1) > 3)[0]
    if len(rows) == 0: return clip.y1
    return clip.y0 + (rows[-1] + 3) * 72 / dpi
