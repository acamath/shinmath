import json, sys, glob, io, urllib.parse
sys.path.insert(0, '/tmp/ws')
import pymupdf, qrcode
import crop

JUA = '/tmp/fonts/Jua-Regular.ttf'; KAU = '/tmp/fonts/KaushanScript-Regular.ttf'
NG = '/tmp/fonts/NanumGothic-Regular.ttf'; NGB = '/tmp/fonts/NanumGothic-Bold.ttf'
PURPLE = (0x4a/255, 0x23/255, 0x91/255); LIME = (0xc9/255, 0xee/255, 0x4a/255); RED = (0.82, 0.12, 0.12); GREY = (0.45, 0.45, 0.45)
W, H = 595.28, 841.89; ML, MR, MT, MB = 36, 36, 34, 44
FULL = W - ML - MR; GUT = 16; COL = (FULL - GUT) / 2
GAP = {'교과': 40, '심화': 64, '사고력': 24}
_orig = {}
def orig(key):
    if key not in _orig:
        _orig[key] = pymupdf.open([f for f in glob.glob('/tmp/src/*.pdf') if key in f][0])
    return _orig[key]

def fonts(page):
    page.insert_font(fontname='jua', fontfile=JUA); page.insert_font(fontname='kau', fontfile=KAU)
    page.insert_font(fontname='ng', fontfile=NG); page.insert_font(fontname='ngb', fontfile=NGB)

def qr_png(text):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=1)
    q.add_data(text); q.make(fit=True)
    b = io.BytesIO(); q.make_image(fill_color='black', back_color='white').save(b, format='PNG'); return b.getvalue()

def header(page, st, url, answer=False):
    fonts(page)
    page.insert_text((ML, MT + 24), '신수학', fontname='jua', fontsize=26, color=PURPLE)
    page.draw_rect(pymupdf.Rect(ML, MT + 29, ML + 74, MT + 33), color=None, fill=LIME)
    page.insert_text((ML + 1, MT + 52), 'Shin Mathematics', fontname='kau', fontsize=12.5, color=RED)
    # 이름
    nx = ML + 150
    page.insert_text((nx, MT + 30), st['name'], fontname='jua', fontsize=30, color=(0, 0, 0))
    nw = pymupdf.Font(fontfile=JUA).text_length(st['name'], 30)
    page.insert_text((nx + nw + 8, MT + 30), st['grade'] + (' · 정답' if answer else ''), fontname='jua', fontsize=16, color=GREY if not answer else RED)
    total = sum(len(p['items']) for p in st['parts'])
    page.insert_text((nx, MT + 56), '2026년 12월      일', fontname='ng', fontsize=11, color=(0.2, 0.2, 0.2))
    page.insert_text((nx + 130, MT + 56), f'점수          / {total}', fontname='ng', fontsize=11, color=(0.2, 0.2, 0.2))
    qs = 78
    page.insert_image(pymupdf.Rect(W - MR - qs, MT - 6, W - MR, MT - 6 + qs), stream=qr_png(url))
    y = MT + 80
    page.draw_line((ML, y), (W - MR, y), color=(0.8, 0.8, 0.8), width=0.8)
    return y + 12

def footer(page, st, i, n, code):
    page.insert_text((ML, H - 22), f"{st['name']}  ·  {code}", fontname='ng', fontsize=8, color=GREY)
    t = f'{i} / {n}'; tw = pymupdf.Font(fontfile=NG).text_length(t, 8)
    page.insert_text((W - MR - tw, H - 22), t, fontname='ng', fontsize=8, color=GREY)

def part_bar(page, y, k, part):
    label = f"{k}부   {part['part']}   {part['range']}   {len(part['items'])}문항"
    page.draw_rect(pymupdf.Rect(ML, y, W - MR, y + 22), color=None, fill=(0.93, 0.93, 0.95))
    page.draw_rect(pymupdf.Rect(ML, y, ML + 4, y + 22), color=None, fill=PURPLE)
    page.insert_text((ML + 12, y + 15.5), label, fontname='jua', fontsize=13, color=PURPLE)
    return y + 34

def place(page, it, x, y, colw, no, answer):
    clip = pymupdf.Rect(it['clip']); s = min(1.0, colw / clip.width)
    tgt = pymupdf.Rect(x, y, x + clip.width * s, y + clip.height * s)
    src = orig(it['key']) if answer else crop.doc(it['key'])
    if it['kind'] == 'circle':
        pix = src[it['page']].get_pixmap(dpi=220, clip=clip)
        page.insert_image(tgt, stream=pix.tobytes('jpeg', jpg_quality=88))
    elif '평가책' in it['key']:
        pix = src[it['page']].get_pixmap(dpi=300, clip=clip)
        page.insert_image(tgt, stream=pix.tobytes('png'))
    else:
        page.show_pdf_page(tgt, src, it['page'], clip=clip)
    nr = pymupdf.Rect(it['num'])
    m = lambda px, py: (x + (px - clip.x0) * s, y + (py - clip.y0) * s)
    a = m(nr.x0 - 2, nr.y0 - 2); b = m(nr.x1 + (7 if '파워' in it['key'] else 2), nr.y1 + 1)
    cover = pymupdf.Rect(max(x, a[0]), max(y, a[1]), b[0], b[1])
    page.draw_rect(cover, color=None, fill=(1, 1, 1))
    page.insert_text((cover.x0 + 1, cover.y0 + 19), str(no), fontname='jua', fontsize=20, color=PURPLE)
    return tgt.height

def build(st, url, code, answer=False):
    doc = pymupdf.open(); pages = []
    def newpage():
        p = doc.new_page(width=W, height=H); fonts(p); pages.append(p); return p
    page = newpage(); y = header(page, st, url, answer)
    no = 0
    for k, part in enumerate(st['parts'], 1):
        f0 = pymupdf.Rect(part['items'][0]['clip']); h0 = f0.height * min(1.0, (COL if f0.width <= 300 else FULL) / f0.width)
        if y + 34 + h0 > H - MB: page = newpage(); y = MT
        y = part_bar(page, y, k, part)
        items = part['items']; i = 0
        while i < len(items):
            it = items[i]; cw = pymupdf.Rect(it['clip']).width
            gap = GAP[part['part']]
            if cw <= 300:
                row = [it] + ([items[i+1]] if i + 1 < len(items) and pymupdf.Rect(items[i+1]['clip']).width <= 300 else [])
                hs = [pymupdf.Rect(r['clip']).height * min(1.0, COL / pymupdf.Rect(r['clip']).width) for r in row]
                if y + max(hs) > H - MB: page = newpage(); y = MT
                for j, r in enumerate(row):
                    no += 1; place(page, r, ML + j * (COL + GUT), y, COL, no, answer)
                y += max(hs) + gap; i += len(row)
            else:
                h = pymupdf.Rect(it['clip']).height * min(1.0, FULL / cw)
                if y + h > H - MB: page = newpage(); y = MT
                no += 1; place(page, it, ML, y, FULL, no, answer); y += h + gap; i += 1
    for i in range(doc.page_count):
        p = doc[i]; fonts(p); footer(p, st, i + 1, doc.page_count, code)
    return doc
