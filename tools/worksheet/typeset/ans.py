import sys, json, glob, subprocess, io
sys.path.insert(0, '/tmp/ws'); sys.path.insert(0, '/tmp/ty')
import pymupdf
from make import b64png, CSS
from PIL import Image
HS = '/tmp/src/[시매쓰] (초등1,2학년용) 영재사고력수학 1031 Pre B (해설).pdf'
def raw(key):
    return pymupdf.open([f for f in glob.glob('/tmp/src/*.pdf') if key in f][0])
def crop_img(d):
    doc = raw(d['key']); pg = doc[d['page']]; r = pymupdf.Rect(d['clip'])
    pix = pg.get_pixmap(dpi=200, clip=r)
    return f'<img src="{b64png(pix.tobytes("png"))}" style="width:{min(r.width * 0.78, 245):.0f}pt">'
def hs_img(i, fr, w):
    pg = pymupdf.open(HS)[i]; R = pg.rect
    r = pymupdf.Rect(R.width * fr[0], R.height * fr[1], R.width * fr[2], R.height * fr[3])
    return f'<img src="{b64png(pg.get_pixmap(dpi=60, clip=r).tobytes("png"))}" style="width:{w}pt">'
# 사고력(1031)·바꾼 문항 정답 (번호: 정답)
OVR = {
 '김민호': {9: '$36\\lt4\\square$ (0~9의 10개)', 10: ('hs', 5, (0.58, 0.805, 0.81, 0.945), 110), 11: '$8703-3708=4995$', 12: '$2,\\ 3,\\ 4,\\ 3,\\ 4,\\ 5,\\ 4$'},
 '양소은': {2: '$17$', 8: '$4$개', 9: '$13$번', 10: '$11$', 11: '$25-45-65-85$', 12: '다'},
 '김가린': {8: '$30$개', 12: '사탕 상자, $850\\,\\text{g}$'},
 '안다연': {1: '$1,\\ 2,\\ 3,\\ 4$', 2: '$0$', 12: '$150$'},
}
OVR['김승찬'] = OVR['김민호']; OVR['김윤찬'] = OVR['양소은']
def build(name, grade, code, out):
    drafts = json.load(open(f'/tmp/draft/{name}.json'))
    ov = OVR.get(name, {})
    cells = []
    for i, d in enumerate(drafts, 1):
        if i in ov:
            v = ov[i]
            body = hs_img(*v[1:]) if isinstance(v, tuple) else f'<p class="at">{v}</p>'
        else:
            body = crop_img(d)
        cells.append(f'<div class="ac"><div class="no">{i}</div><div class="ab">{body}</div></div>')
    html = (f'<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file:///tmp/kx/node_modules/katex/dist/katex.min.css"><style>{CSS}'
            '@page{size:A4;margin:11mm 0} .ap{width:210mm;padding:0 12mm;} .ah{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1.3px solid #111;padding-bottom:5px;margin-bottom:8px}'
            '.ah b{font-family:Jua;font-size:17pt;color:#4a2391;font-weight:400} .ag{columns:2;column-gap:14px} .ac{break-inside:avoid;display:flex;gap:6px;border-bottom:1px dashed #ccc;padding:6px 0}'
            '.ac .no{font-size:12pt;min-width:22px} .ab img{max-width:100%} .at{color:#d01f1f;font-size:12pt;margin:2px 0}</style></head><body>'
            f'<div class="ap"><div class="ah"><b>신수학 정답</b><span>{name} {grade} · {code}</span></div><div class="ag">{"".join(cells)}</div></div></body></html>')
    open('/tmp/ty/raw.html', 'w').write(html)
    subprocess.run(['node', '/tmp/ty/render.js', '/tmp/ty/raw.html', '/tmp/ty/page.html'], check=True)
    subprocess.run(['node', '/tmp/ty/pdf.js', '/tmp/ty/page.html', out], check=True)
if __name__ == '__main__':
    build(*sys.argv[1:5])
