import json, sys, io, base64, html, importlib.util, urllib.parse, subprocess
sys.path.insert(0, '/tmp/ws')
import pymupdf, qrcode, crop
CIRC = '①②③④⑤⑥⑦⑧⑨⑩'
F = '/tmp/kx/node_modules/pretendard/dist/public/static/'
CSS = open('/tmp/ty/style.css').read().replace('%F%', F)

def b64png(b): return 'data:image/png;base64,' + base64.b64encode(b).decode()
def qr(text):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=1); q.add_data(text); q.make(fit=True)
    b = io.BytesIO(); q.make_image().save(b, format='PNG'); return b64png(b.getvalue())

def trim(im, pad=6):
    from PIL import ImageOps
    g = ImageOps.invert(im.convert('L')).point(lambda v: 255 if v > 22 else 0)
    b = g.getbbox()
    if not b: return im
    return im.crop((max(b[0] - pad, 0), max(b[1] - pad, 0), min(b[2] + pad, im.width), min(b[3] + pad, im.height)))

def fig_img(d, which, answer=False, scale=1, rect=None):
    if rect:
        u = pymupdf.Rect(rect)
        src = crop.doc(d['key'])
        pix = src[d['page']].get_pixmap(dpi=300, clip=u)
        from PIL import Image as _I
        im = _I.open(io.BytesIO(pix.tobytes('png'))).convert('RGB'); w0 = im.width; im = trim(im)
        bio = io.BytesIO(); im.save(bio, 'PNG')
        return f'<img class="fig" src="{b64png(bio.getvalue())}" style="width:{u.width * scale:.1f}pt">'
    rs = [pymupdf.Rect(d['figs'][i]) for i in which]
    u = rs[0]
    for r in rs[1:]: u |= r
    pg = crop.doc(d['key'])[d['page']]
    chars = [(lambda r, ch: (setattr(r, 'ch', ch), r)[1])(pymupdf.Rect(c['bbox']), c['c']) for b in pg.get_text('rawdict')['blocks'] for l in b.get('lines', []) for s in l['spans'] for c in s['chars'] if c['c'].strip()]
    okc = lambda c: c.width < 20 and not ('\uac00' <= c.ch <= '\ud7a3') and c.ch not in '()'
    g = pymupdf.Rect(u.x0 - 3, u.y0 - 2, u.x1 + 3, u.y1 + 2)
    acc = [c for c in chars if okc(c) and c.intersects(g)]
    grew = True
    while grew:
        grew = False
        for c in chars:
            if c in acc or not okc(c): continue
            for a in acc:
                vo = min(a.y1, c.y1) - max(a.y0, c.y0)
                if vo > 0.5 * min(a.height, c.height) and max(a.x0 - c.x1, c.x0 - a.x1) < 2.5:
                    acc.append(c); grew = True; break
    for c in acc: u |= c; c.ok = True
    u = pymupdf.Rect(u.x0 - 2, u.y0 - 2, u.x1 + 2, u.y1 + 2)
    src = (pymupdf.open([f for f in __import__('glob').glob('/tmp/src/*.pdf') if d['key'] in f][0]) if answer else crop.doc(d['key']))
    pix = src[d['page']].get_pixmap(dpi=300, clip=u)
    k = 300 / 72
    for c in chars:
        if getattr(c, 'ok', False) or not c.intersects(u): continue
        r = pymupdf.IRect(int((c.x0 - u.x0 - .5) * k), int((c.y0 - u.y0 - .5) * k), int((c.x1 - u.x0 + .5) * k) + 1, int((c.y1 - u.y0 + .5) * k) + 1)
        pix.set_rect(r & pymupdf.IRect(0, 0, pix.width, pix.height), (255,) * pix.n)
    return f'<img class="fig" src="{b64png(pix.tobytes("png"))}" style="width:{u.width * scale:.1f}pt">'

import re
UNIT = r'(?:kg|cm|mm|km|m|g|L|mL)'
def am(t):
    toks = re.split(r'(\$[^$]*\$|<[^>]*>|&[a-z]+;)', t)
    out = []
    for k, seg in enumerate(toks):
        if k % 2 == 0:
            seg = re.sub(r'(?<![A-Za-z])(\d+(?:\.\d+)?)(?:\s*(' + UNIT + r'))?(?![A-Za-z])', lambda m: '$' + m.group(1) + (r'\,\text{' + m.group(2) + '}' if m.group(2) else '') + '$', seg)
            seg = re.sub(r'(?<![A-Za-z$\\{])(' + UNIT + r')(?![A-Za-z])', r'$\\text{\1}$', seg)
            seg = re.sub(r'(?<![A-Za-z$\\{])([A-Z]{1,4})(?![A-Za-z])', r'$\\mathrm{\1}$', seg)
            # 새로 생긴 수식 + 바로 뒤 글자(조사·쉼표)는 줄바꿈 없이
            seg = re.sub(r'(\$[^$]+\$[^\s$]*)', r'<span class="nw">\1</span>', seg)
            out.append(seg)
        elif seg.startswith('$'):
            nxt = toks[k + 1] if k + 1 < len(toks) else ''
            m = re.match(r'[^\s$<&]*', nxt)
            tail = m.group(0) if m else ''
            if tail: toks[k + 1] = nxt[len(tail):]
            out.append(f'<span class="nw">{seg}{tail}</span>')
        else:
            out.append(seg)
    return ''.join(out)

def q_html(no, sp, d):
    sp = dict(sp)  # SQ_FIX
    for k in ('text', 'note', 'mathbox', 'html'):
        if isinstance(sp.get(k), str): sp[k] = sp[k].replace('$\\square$', '<span class="box"></span>').replace('\\square', '\\boxed{\\phantom{0}}')
    if sp.get('choices'): sp['choices'] = [c.replace('\\square', '\\boxed{\\phantom{0}}') for c in sp['choices']]
    for k in ('text', 'note'):
        if sp.get(k): sp[k] = am(sp[k])
    if sp.get('choices'): sp['choices'] = [am(c) for c in sp['choices']]
    h = [f'<div class="q"><div class="no">{no}</div><div class="body">']
    h.append(f'<p class="qt">{sp["text"]}</p>')
    if sp.get('note'): h.append(f'<p class="note">{sp["note"]}</p>')
    if sp.get('box'): h.append('<div class="bogi"><span>보기</span>' + ''.join(f'<p>{l}</p>' for l in sp['box']) + '</div>')
    if sp.get('mathbox'): h.append(f'<div class="mathbox">${sp["mathbox"]}$</div>')
    if sp.get('table'):
        rows = sp['table']
        h.append('<table class="tb">' + ''.join('<tr>' + ''.join(f'<{"th" if (j == 0 or (i == 0 and sp.get("thead"))) else "td"}>{am(str(c))}</{"th" if (j == 0 or (i == 0 and sp.get("thead"))) else "td"}>' for j, c in enumerate(r)) + '</tr>' for i, r in enumerate(rows)) + '</table>')
    if sp.get('html'):
        sp['html'] = re.sub(r'\{R:([\d.,]+)(?::([\d.]+))?\}', lambda m: fig_img(d, None, scale=float(m.group(2) or 1), rect=[float(v) for v in m.group(1).split(',')]), sp['html'])
        sp['html'] = am(sp['html'])
    if sp.get('cap'): h.append(f'<p class="cap">{sp["cap"]}</p>')
    if sp.get('svg'): h.append(f'<div class="figwrap">{sp["svg"]}</div>')
    if sp.get('fig'): h.append(f'<div class="figwrap">{fig_img(d, sp["fig"], scale=sp.get("scale", 1))}</div>')
    if sp.get('img'):
        from PIL import Image as _I
        p, fr, wpt = sp['img']; im = _I.open(p).convert('RGB'); W, H = im.size
        im = im.crop((int(fr[0] * W), int(fr[1] * H), int(fr[2] * W), int(fr[3] * H)))
        im = trim(im); bio = io.BytesIO(); im.save(bio, 'PNG')
        h.append(f'<div class="figwrap"><img class="fig" src="{b64png(bio.getvalue())}" style="width:{wpt}pt"></div>')
    if sp.get('rect'): h.append(f'<div class="figwrap">{fig_img(d, None, scale=sp.get("scale", 1), rect=sp["rect"])}</div>')
    if sp.get('html') and not sp.get('html_after'): h.append(sp['html'])
    if sp.get('choices'):
        c = sp.get('cols', 3)
        h.append(f'<div class="choices" style="grid-template-columns:repeat({c},1fr)">' + ''.join(f'<div class="ch"><span class="cn">{CIRC[i]}</span><span>{t}</span></div>' for i, t in enumerate(sp['choices'])) + '</div>')
    if sp.get('html') and sp.get('html_after'): h.append(sp['html'])
    if sp.get('ans') == 'paren': h.append('<div class="paren">(<span></span>)</div>')
    h.append('</div></div><div class="sol">풀이</div>')
    h = [re.sub(r'<p>(?![\s]*(?:[•·㉠-㉿①-⑳]|\(\d))', '<p class="pl">', x) for x in h]
    return ''.join(h)

def build(name, grade, code, specs, drafts, out_pdf):
    url = 'https://shinmath.vercel.app/w/' + code + '?' + urllib.parse.urlencode({'n': name, 'g': grade})
    total = len(specs); pages = []
    for i in range(0, total, 2):
        rng = drafts[i]['range']
        first = i == 0
        import os
        hv = os.environ.get('HV', 'A')
        if not first: head = f'<div class="head"><b>신수학</b><span>{rng}</span></div>'
        elif hv == 'A':
            head = (f'<div class="hA"><div class="logo"><b>신수학</b><i>Shin Mathematics</i></div>'
                    f'<table class="info"><tr><th>이름</th><th>학년</th><th>점수</th></tr><tr><td>{name}</td><td>{grade}</td><td class="sc"><span></span>/ {total}</td></tr></table>'
                    f'<img class="qr" src="{qr(url)}"></div><div class="rng1">{rng}</div>')
        else:
            head = (f'<div class="hB"><div class="hBl"><div class="hBt"><b>신수학</b><i>Shin Mathematics</i></div>'
                    f'<div class="hBf"><span><em>이름</em>{name}</span><span><em>학년</em>{grade}</span><span><em>점수</em><u></u>/ {total}</span></div></div>'
                    f'<img class="qr" src="{qr(url)}"></div><div class="rng1">{rng}</div>')
        cols = ''.join(f'<div class="col">{q_html(j + 1, specs[j], drafts[j])}</div>' for j in range(i, min(i + 2, total)))
        pages.append(f'<section class="page">{head}<div class="cols">{cols}</div><div class="foot"><span>{name} · {code}</span><span>{len(pages) + 1} / {(total + 1) // 2}</span></div></section>')
    doc = f'<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file:///tmp/kx/node_modules/katex/dist/katex.min.css"><style>{CSS}</style></head><body>{"".join(pages)}</body></html>'
    open('/tmp/ty/raw.html', 'w').write(doc)
    subprocess.run(['node', '/tmp/ty/render.js', '/tmp/ty/raw.html', '/tmp/ty/page.html'], check=True)
    subprocess.run(['node', '/tmp/ty/pdf.js', '/tmp/ty/page.html', out_pdf], check=True)

if __name__ == '__main__':
    name, grade, code, specf, out = sys.argv[1:6]
    spec = importlib.util.spec_from_file_location('s', specf); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    drafts = json.load(open(f'/tmp/draft/{name}.json'))
    build(name, grade, code, m.S, drafts, out)
