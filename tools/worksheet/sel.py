import json, random, glob, pymupdf, numpy as np
import crop, pick

MID = {'중1-1': [('소인수분해',5,20),('정수와 유리수',23,44),('문자의 사용과 식',47,56),('일차방정식',59,74),('좌표평면과 그래프',77,86),('정비례와 반비례',89,101)],
       '중1-2': [('기본 도형',5,24),('작도와 합동',27,36),('다각형',39,54),('원과 부채꼴',57,70),('다면체와 회전체',73,84),('입체도형의 겉넓이와 부피',87,100),('자료의 정리와 해석',103,119)]}
SANG = json.load(open('/tmp/ws/sang.json'))
_used = set()

def P(**k): return k

def kyogwa(sem, n, seed):
    g, t = sem.split('-')
    key = f'(초{g}-{t}) 개념플러스유형' if g in '12' else f'(초{g}-{t}) 개념플러스유형 라이트 평가책'
    if g in '12': key += ' 평가책'
    out = []
    for x in pick.pick(sem, n, seed, _used):
        d = crop.doc(key); pg = d[x['page'] - 1]
        sp = crop.numspans(pg, [pick.FONT[g]])
        if x['no'] not in dict(sp): print('!! missing', x['id']); continue
        clip = crop.region(pg, x['no'], sp, pg.rect.height - 30, tag=18, rmargin=36, toppad=2)
        out.append(P(key=key, page=x['page'] - 1, clip=tuple(clip), num=tuple(dict(sp)[x['no']]), kind='num',
                     src=dict(book='개념플러스유형 ' + ('평가책' if g in '12' else '라이트 평가책'), grade=f'초{g}', term=int(t), unit=x['unit'], page=x['page'], no=x['no'], round=x['round']),
                     answer=x.get('answer') or '', part='교과'))
    return out

def middle(sem, chap, n, seed):
    rnd = random.Random(seed)
    name, a, b = MID[sem][chap]
    key = f'({sem}) 개념플러스유형 파워 (교사용'
    d = crop.doc(key)
    cands = []
    for p in range(a, b + 1):
        pg = d[p]; sp = crop.numspans(pg, [('Bebas', 14.6)])
        for nn, r in sp: cands.append((p, nn))
    cands.sort(key=lambda c: c[1])
    lo, hi = int(len(cands) * .3), int(len(cands) * .85)
    pool = [c for c in cands[lo:hi] if (key, c) not in _used]
    out = []
    rnd.shuffle(pool)
    for p, nn in pool:
        if len(out) >= n: break
        pg = d[p]; sp = crop.numspans(pg, [('Bebas', 14.6)])
        clip = crop.region(pg, nn, sp, pg.rect.height - 40, two_col=True, rmargin=42, toppad=2)
        txt = pg.get_text(clip=clip)
        if '풀이 과정' in txt or '서술형' in txt or 'y`' in txt or clip.height > 260: continue
        _used.add((key, (p, nn)))
        out.append(P(key=key, page=p, clip=tuple(clip), num=tuple(dict(sp)[nn]), kind='num',
                     src=dict(book='개념플러스유형 파워', grade='중1', term=int(sem[-1]), unit=f'{chap+1}. {name}', page=p + 1, no=nn), answer='', part='교과'))
    return out

def sang(sem, n, seed):
    rnd = random.Random(seed)
    key = f'(초{sem}) 디딤돌 최상위 S'
    d = crop.doc(key)
    pages = [(p, u) for p, u in SANG['초' + sem] if u]
    units = sorted(set(u for _, u in pages))
    sel = [units[round(i * (len(units) - 1) / max(1, n - 1))] for i in range(n)] if n > 1 else [units[len(units)//2]]
    out = []
    for u in sel:
        ps = [p for p, uu in pages if uu == u]
        for _ in range(30):
            p = rnd.choice(ps); segs = crop.seg_label(d[p])
            segs = [s for s in segs if not is_essay(d[p], s) and (s.y1 - s.y0) < 300]
            segs = [s for s in segs if (key, p, round(s.y0)) not in _used]
            if segs: break
        s = rnd.choice(segs); _used.add((key, p, round(s.y0)))
        out.append(P(key=key, page=p, clip=tuple(s), num=(58, s.y0, 106, s.y0 + 30), kind='label',
                     src=dict(book='최상위 S', grade='초' + sem.split('-')[0], term=int(sem[-1]), unit=u, page=p + 1), answer='', part='심화'))
    return out

def is_essay(pg, s):
    pix = pg.get_pixmap(dpi=40, clip=pymupdf.Rect(25, s.y0, 57, s.y0 + 30), colorspace=pymupdf.csGRAY)
    a = np.frombuffer(pix.samples, np.uint8)
    return (a < 200).sum() > 15

def think(book, page, idx, x0, x1, unit, top=60):
    key = f'1031 {book} (본문)'
    d = crop.doc(key); pg = d[page]
    segs = crop.seg_circles(pg, x0=x0, x1=x1, dark='초급' in book, top=top)
    s = segs[idx]
    s.y1 = min(s.y1, crop.ink_bottom_scan(pg, pymupdf.Rect(s.x0, s.y0, s.x1, s.y1)) + 4)
    return P(key=key, page=page, clip=tuple(s), num=(x0 - 12, s.y0 - 2, x1 + 8, s.y0 + 44), kind='circle',
             src=dict(book='시매쓰 영재사고력수학 1031 ' + book, grade='초1~2' if 'Pre' in book else '초3~4', unit=unit, page=page + 1), answer='', part='사고력')
