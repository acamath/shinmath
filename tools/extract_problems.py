"""개념플러스유형 교사용 PDF → 문항별 학생용 이미지 + 입력칸 좌표/정답 + 선잇기 정답 + 정답 이미지

사용: python extract2.py 원본.pdf 출력폴더 학년학기(예: 4-1) 책이름(예: 평가책)
출력: 출력폴더/q/ID.webp, a/ID.webp, items.json
"""
import json, re, sys, os
import numpy as np
import pymupdf
from PIL import Image
from scipy import ndimage
import docbuild

DPI = 150
S = DPI / 72
MAG = 0xFF00FF
FRAC = re.compile(r'\d+/\d+')
TRICKY = re.compile(r'또는|=|/|\\|[\ue000-\uf8ff]')  # 여러 답·식·분수는 자기채점
SKIP_ANS = {'∨', '∨∨', '풀이', '예', '답', '|', '\ue3c4', '\u200c'}


def open_with_teacher(path, rgb):
    d = pymupdf.open(path)
    for x in range(1, d.xref_length()):
        try:
            o = d.xref_object(x)
        except Exception:
            continue
        if o.startswith('[ /Separation /teacher'):
            d.update_object(x, '[ /Separation /teacher /DeviceRGB << /FunctionType 2 /N 1 /Domain [0 1] /C0 [1 1 1] /C1 [%s] >> ]' % rgb)
    return d


def render(page):
    pix = page.get_pixmap(dpi=DPI, colorspace=pymupdf.csRGB)
    return np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.h, pix.w, 3).copy()


LABEL = re.compile(r'^(방법\s*\d+|풀이|답|이유)?\s*\|?$')


def clean_doc(doc):
    """서술형 표시('풀이|', '방법 1|', '답|')만 있는 줄, 글자 없는 선·띠(쓰는 줄, 분홍 띠)는 지움"""
    out = []
    for b in doc:
        if b['t'] == 'line':
            txt = ''.join(t.get('s', '#' if ('b' in t or 'fb' in t) else '') for t in b['tokens']).replace(' ', '')
            if LABEL.match(txt):
                continue
        if b['t'] == 'svg' and '<text' not in b['svg'] and '<image' not in b['svg'] and b['svg'].count('<path') <= 2:
            continue
        out.append(b)
    return out


CTRLX = re.compile(r'[\x00-\x1f-]')


def cloze(explain):
    """서술형 모범답안 → 괄호넣기: 식의 '=' 뒤 결과와, 같은 수가 문장 끝 쪽에 다시 나오면 그 수를 빈칸으로"""
    txt = explain.split('채점 기준')[0]
    sents = [x.strip(' ❶❷❸❹❺❻❼❽❾❿') .strip() for x in re.split(r'」', txt)]
    sents = [x for x in sents if x and not re.fullmatch(r'[❶-❿\s]*', x)]
    if not sents or any(re.search(r'[/\\-]|\x07', x) for x in sents):
        return None
    lines, bl = [], []
    for x in sents:
        x = re.sub(r'\s+', ' ', x)
        x = re.sub(r'(\d)\s+(?=[가-힣a-zA-Z%°(])', r'\1', x)
        x = re.sub(r'\s*=\s*', '=', x)
        x = re.sub(r'(?<=[\d)°])\s*([+×÷-])\s*(?=[\d(])', r'\1', x)
        nums = list(re.finditer(r'(?<![\d.])\d+(?:\.\d+)?', x))
        pick = []
        res = set()
        for m in nums:
            pre = x[:m.start()].rstrip()
            post = x[m.end():].lstrip()
            if pre.endswith('=') and not re.match(r'[+\-×÷x*]', post):
                pick.append(m); res.add(m.group())
        tail = [m for m in nums if m.group() in res and m not in pick and not x[:m.start()].rstrip().endswith('=')]
        if tail:
            pick.append(tail[-1])
        pick.sort(key=lambda m: m.start())
        toks, pos = [], 0
        for m in pick:
            if m.start() > pos:
                toks.append({'s': x[pos:m.start()]})
            toks.append({'b': len(bl)})
            bl.append({'x': 0, 'y': 0, 'w': 0, 'h': 0, 'answer': m.group(), 'accept': [m.group()], 'pos': {'inline': True}})
            pos = m.end()
        if pos < len(x):
            toks.append({'s': x[pos:]})
        lines.append({'t': 'line', 'tokens': toks, 'indent': 0, 'right': False})
    if not bl or len(bl) > 6:
        return None
    return lines, bl


def spans(page):
    out, seen = [], set()
    for b in page.get_text('rawdict')['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                raw = ''.join(' ' if c['c'] == '`' else c['c'] for c in s['chars'])
                t = raw.strip()
                if not t:
                    continue
                key = (t, tuple(round(v) for v in s['bbox']), round(s['chars'][0]['origin'][0]))
                if key in seen:  # 굵게 하려고 두 번 찍은 글자
                    continue
                seen.add(key)
                out.append({'t': t, 'raw': raw, 'size': s['size'], 'font': s['font'], 'color': s['color'], 'bbox': s['bbox'], 'oy': s['origin'][1],
                            'k': len(out), 'chars': [(' ' if c['c'] == '`' else c['c'], c['origin'][0], c['bbox'][2] - c['bbox'][0]) for c in s['chars']]})
    return out


def lines_of(items, ytol=4.5):
    items = sorted(items, key=lambda s: (round(s['oy'] / ytol), s['bbox'][0]))
    out = []
    for s in sorted(items, key=lambda s: (s['oy'], s['bbox'][0])):
        for l in out:
            if abs(l['oy'] - s['oy']) < ytol:
                l['items'].append(s)
                break
        else:
            out.append({'oy': s['oy'], 'items': [s]})
    for l in out:
        l['items'].sort(key=lambda s: s['bbox'][0])
    out.sort(key=lambda l: l['oy'])
    return out


def norm(s):
    return s.replace(' ', '').replace(',', '')


def variants(text):
    vs = set()
    for p in [p.strip() for p in re.split(r'또는', text) if p.strip()]:
        n = norm(p)
        vs.add(n)
        m = re.fullmatch(r'([0-9./]+)([가-힣a-zA-Z°]+)', n)  # 10000장 → 10000 도 정답
        if m:
            vs.add(m.group(1))
    return sorted(vs)


def blanks_from(ans):
    """정답 글자들 → 입력칸 묶음 (같은 줄에서 가까운 글자끼리, '또는' 줄은 위 칸의 다른 정답)"""
    boxes = []
    for l in lines_of(ans):
        cur = None
        for s in l['items']:
            if cur and s['bbox'][0] - cur['x1'] < 9:
                cur['t'] += ('' if s['bbox'][0] - cur['x1'] < 2.2 else ' ') + s['t']
                cur['x1'] = max(cur['x1'], s['bbox'][2]); cur['y0'] = min(cur['y0'], s['oy'] - s['size'] * 0.9); cur['y1'] = max(cur['y1'], s['oy'] + s['size'] * 0.25)
            else:
                cur = {'t': s['t'], 'x0': s['bbox'][0], 'x1': s['bbox'][2], 'y0': s['oy'] - s['size'] * 0.9, 'y1': s['oy'] + s['size'] * 0.25, 'oy': s['oy']}
                boxes.append(cur)
    merged = []
    for b in boxes:
        if merged and b['t'].startswith('또는') and abs(b['oy'] - merged[-1]['oy']) < 30:
            m = merged[-1]
            m['t'] += ' ' + b['t']
            m['x0'] = min(m['x0'], b['x0']); m['x1'] = max(m['x1'], b['x1']); m['y1'] = max(m['y1'], b['y1'])
        else:
            merged.append(b)
    return merged


def main(pdf, outdir, gt, bookname, code):
    os.makedirs(os.path.join(outdir, 'q'), exist_ok=True)
    os.makedirs(os.path.join(outdir, 'a'), exist_ok=True)
    os.makedirs(os.path.join(outdir, 'f'), exist_ok=True)
    dw = open_with_teacher(pdf, '1 1 1'); db = open_with_teacher(pdf, '0 0 0'); dm = open_with_teacher(pdf, '1 0 1')
    do = pymupdf.open(pdf)
    items, unit, unit_idx, kind, rnd = [], None, 0, None, 0
    for pno in range(len(do)):
        pm = dm[pno]
        W, H = pm.rect.width, pm.rect.height
        mid = W / 2
        sp = spans(pm)
        topsp = sorted([s for s in sp if s['bbox'][1] < 100], key=lambda s: s['bbox'][0])
        top = ' '.join(s['t'] for s in topsp)
        hdr = ' '.join(s['t'] for s in topsp if 11 < s['size'] < 18 and s['color'] != MAG)
        m = re.search(r'(?:^|\s)(\d{1,2})\s*\.\s*([^\d\s][^|]*?)\s*$', hdr) or re.search(r'(?:^|\s)(\d{1,2})\s*\.\s*(\d+\s*까지의\s*수)', hdr)
        if '학업' in top and '성취도' in top:
            if kind != 'final':
                unit, kind, rnd = '학업 성취도 평가', 'final', 0
                unit_idx += 1
        elif m and '평가' in top:
            name = f"{m.group(1)}. {m.group(2).strip()}"
            if name != unit:
                unit, rnd = name, 0
                unit_idx += 1
            kind = 'essay' if '서술형 평가' in top else 'unit'
        elif '서술형 평가' in top:
            kind = 'essay'
        elif '단원 평가' in top and kind == 'final':
            cand = [s['t'] for s in topsp if 11 < s['size'] < 18 and '평가' not in s['t'] and not s['t'].isdigit() and s['t'] not in ('점수', '확인', '회')]
            if cand:
                unit, kind, rnd = cand[0], 'unit', 0
                unit_idx += 1
        elif '메모' in top:
            kind = 'memo'
        if kind not in ('unit', 'final', 'essay') or unit is None:
            continue
        nums = [s for s in sp if 'DIN' in s['font'] and s['size'] >= 19 and s['t'].isdigit() and s['color'] != MAG]
        if not nums:
            continue
        if any(int(n['t']) == 1 for n in nums):
            rnd += 1
        rnd = max(rnd, 1)
        A = render(dw[pno]); B = render(db[pno]); O = render(do[pno])
        mask = np.abs(A.astype(int) - B.astype(int)).sum(2) > 30
        mask = ndimage.binary_dilation(mask, iterations=1)
        idx = ndimage.distance_transform_edt(mask, return_distances=False, return_indices=True)
        C = A[idx[0], idx[1]]
        draws = [d for d in pm.get_drawings() if (d.get('color') and tuple(round(c, 2) for c in d['color'][:3]) == (1, 0, 1))
                 or (d.get('fill') and tuple(round(c, 2) for c in d['fill'][:3]) == (1, 0, 1))]
        footer = H - 38
        alld = pm.get_drawings()
        pimgs = [pymupdf.Rect(im['bbox']) for im in pm.get_image_info()]
        def save_svgs(doc, svgs, base):
            for b in doc:
                if b['t'] == 'svg':
                    b['svg'] = svgs[b['i']]
                    del b['i']
        contexts = []  # (첫 번호, 끝 번호, doc)
        for cl in lines_of([s for s in sp if s['color'] != MAG]):
            first = cl['items'][0]
            ltxt = ''.join(x['t'] for x in cl['items']).replace('\u2006', '').replace(' ', '')
            mm = re.match(r'^\(?(\d+)[-~∼](\d+)\)?', ltxt)
            if mm and 'din' in first['font'].lower() and 10 < first['size'] < 17:
                cx0 = 36 if first['bbox'][0] < mid else mid + 2
                cx1 = mid - 2 if first['bbox'][0] < mid else W - 42
                below = [n for n in nums if (n['bbox'][0] < mid) == (first['bbox'][0] < mid) and n['bbox'][1] > first['bbox'][1]]
                cy1 = (min(n['bbox'][1] for n in below) - 10) if below else footer
                cy0 = cl['oy'] - 16
                cbody = [x for x in sp if x['color'] != MAG and cx0 - 2 <= (x['bbox'][0] + x['bbox'][2]) / 2 <= cx1 + 2 and cy0 <= x['oy'] <= cy1]
                try:
                    cdoc, _, csvgs, _ = docbuild.build(cbody, [], alld, pimgs, cx0, cx1, cy0, cy1, C, S, lines_of)
                except Exception as e:
                    print('context fail', pno + 1, e, flush=True); continue
                if cdoc and cdoc[0]['t'] == 'line' and cdoc[0]['tokens'] and 's' in cdoc[0]['tokens'][0]:
                    cdoc[0]['tokens'][0]['s'] = re.sub(r'^\s*\(?\s*(\d+)\s*[-~∼]\s*(\d+)\s*\)?\s*', r'(\1~\2) ', cdoc[0]['tokens'][0]['s'])
                cid = f"{gt}-{code}-p{pno + 1}-c{len(contexts)}"
                save_svgs(cdoc, csvgs, cid)
                contexts.append((int(mm.group(1)), int(mm.group(2)), cdoc))
        for col in (0, 1):
            cn = sorted([n for n in nums if (n['bbox'][0] < mid) == (col == 0)], key=lambda n: n['bbox'][1])
            x0 = 36 if col == 0 else mid + 2
            x1 = mid - 2 if col == 0 else W - 42
            for i, n in enumerate(cn):
                y0 = n['bbox'][1] - 8
                y1 = (cn[i + 1]['bbox'][1] - 10) if i + 1 < len(cn) else footer
                for s in sp:  # 다음 문항 위 '시험에 꼭 나오는 문제' 배지
                    if s['t'].startswith('시험에') and n['bbox'][3] < s['bbox'][1] < y1 and x0 - 2 <= s['bbox'][0] <= x1:
                        y1 = min(y1, s['bbox'][1] - 4)
                inr = lambda bb: x0 - 2 <= (bb[0] + bb[2]) / 2 <= x1 + 2 and y0 <= (bb[1] + bb[3]) / 2 <= y1
                region = [s for s in sp if inr(s['bbox'])]
                body = [s for s in region if s['color'] != MAG and s is not n]
                body_text = ' '.join(' '.join(x['t'] for x in l['items']) for l in lines_of(body))
                tspans = [s for s in region if s['color'] == MAG and s['t'] not in SKIP_ANS]
                essay = kind == 'essay' or '풀이 과정' in body_text or bool(re.search(r'방법\s*\d\s*\|', body_text))
                if essay:
                    # 서술형: '답' 옆 칸만 입력칸으로
                    labels = [s for s in body if s['t'] in ('답', '답|') or s['t'].startswith('답')]
                    ans = [s for s in tspans if any(abs(s['oy'] - lb['oy']) < 7 and s['bbox'][0] > lb['bbox'][0] for lb in labels)]
                else:
                    ans = [s for s in tspans if s['size'] >= 9.4 and not (s['font'].startswith('BTsusic') and 'old' not in s['font'])
                           and not re.fullmatch(r'[❶-❿]+', s['t'])]
                has_example = any(s['color'] == MAG and (s['t'] == '예' or s['t'].startswith('\ue3c4')) for s in region)
                blanks = blanks_from(ans)
                rd = [d for d in draws if inr(tuple(d['rect'])) and (d['rect'].width >= 30 or d['rect'].height >= 16)]
                segs = []
                other_draw = False
                for d in rd:
                    for it in d['items']:
                        if it[0] == 'l':
                            p1, p2 = it[1], it[2]
                            if abs(p1.x - p2.x) + abs(p1.y - p2.y) > 25:
                                segs.append((p1, p2))
                        elif it[0] in ('c', 're', 'qu'):
                            other_draw = True
                match = None
                if segs and re.search(r'이어|연결', body_text):
                    anchors, pairs = [], []
                    def aid(p):
                        for k, a in enumerate(anchors):
                            if abs(a[0] - p.x) < 6 and abs(a[1] - p.y) < 6:
                                return k
                        anchors.append((p.x, p.y)); return len(anchors) - 1
                    for p1, p2 in segs:
                        a, b = aid(p1), aid(p2)
                        if a != b:
                            pairs.append(sorted([a, b]))
                    match = {'anchors': anchors, 'pairs': pairs}
                    # 정답 선 끝만 점이 되면 답이 드러남 → 책에 찍힌 모든 점을 후보로
                    cands = []
                    for d in alld:
                        r = d['rect']; f = d.get('fill')
                        if not inr(tuple(r)) or not f or max(f[:3]) > 0.4 or tuple(round(v, 2) for v in f[:3]) == (1.0, 0.0, 1.0):
                            continue
                        if 1.5 <= r.width <= 9 and 1.5 <= r.height <= 9 and abs(r.width - r.height) < 1.5 and any(it[0] == 'c' for it in d['items']):
                            c = ((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2)
                            if not any(abs(c[0] - q[0]) < 2 and abs(c[1] - q[1]) < 2 for q in cands):
                                cands.append(c)
                    near = []
                    for ax, ay in anchors:
                        k = min(range(len(cands)), key=lambda k: (cands[k][0] - ax) ** 2 + (cands[k][1] - ay) ** 2) if cands else None
                        near.append(k if k is not None and (cands[k][0] - ax) ** 2 + (cands[k][1] - ay) ** 2 < 64 else None)
                    if cands and None not in near and len(cands) > len(set(near)) - 1 and len(cands) <= 40:
                        match = {'anchors': cands, 'pairs': [sorted([near[a], near[b]]) for a, b in pairs if near[a] != near[b]]}
                # ○표 하기: 괄호 ( ) 여러 개 중 선생님 동그라미가 들어간 곳이 정답
                choice = None
                if '표' in body_text and not blanks:
                    circles = [d['rect'] for d in draws if inr(tuple(d['rect'])) and all(it[0] == 'c' for it in d['items']) and 5 < d['rect'].width < 40]
                    opens = [s for s in body if s['t'].startswith('(')]
                    opts = []
                    for o in opens:
                        cl = [c for c in body if c['t'].endswith(')') and abs(c['oy'] - o['oy']) < 5 and c['bbox'][0] > o['bbox'][0]]
                        if cl:
                            c = min(cl, key=lambda c: c['bbox'][0])
                            opts.append((o['bbox'][0], min(o['bbox'][1], c['bbox'][1]), c['bbox'][2], max(o['bbox'][3], c['bbox'][3])))
                    if len(opts) >= 2 and circles:
                        corr = [k for k, b in enumerate(opts) if any(b[0] - 3 <= (r.x0 + r.x1) / 2 <= b[2] + 3 and b[1] - 6 <= (r.y0 + r.y1) / 2 <= b[3] + 6 for r in circles)]
                        if corr:
                            choice = {'options': opts, 'correct': corr}
                why = None
                if choice:
                    mode = 'choice'
                elif match and match['pairs']:
                    mode = 'match'
                elif blanks and not any((TRICKY.search(b['t']) and not FRAC.fullmatch(b['t'])) or len(b['t']) > 12 for b in blanks) and not (has_example and not essay) and not other_draw and not (segs and re.search(r'그려|그리|긋', body_text)) and not re.search(r'그려|그리시오|색칠하|색칠해|재어|어림|그래프로', body_text):
                    mode = 'input'
                else:
                    mode = 'self'
                why = {'blanks': len(blanks), 'ex': has_example, 'draw': other_draw, 'segs': len(segs)}
                q = C[int(y0 * S):int(y1 * S), int(x0 * S):int(x1 * S)]
                a = O[int(y0 * S):int(y1 * S), int(x0 * S):int(x1 * S)]
                g = np.minimum(q.min(axis=2), a.min(axis=2))
                rows = np.where((g < 235).any(axis=1))[0]
                if len(rows) == 0 or q.shape[1] < 20:
                    continue
                bottom = min(q.shape[0], rows[-1] + 12)
                q, a = q[:bottom], a[:bottom]
                hpt = bottom / S; wpt = x1 - x0
                pct = lambda x, y: (round((x - x0) / wpt * 100, 2), round((y - y0) / hpt * 100, 2))
                bl = []
                for b in blanks:
                    cx = (b['x0'] + b['x1']) / 2
                    half = max((b['x1'] - b['x0']) / 2 + 5, 16)
                    bx, by = pct(cx - half, b['y0'] - 3)
                    bx2, by2 = pct(cx + half, b['y1'] + 3)
                    bl.append({'x': bx, 'y': by, 'w': round(bx2 - bx, 2), 'h': round(by2 - by, 2), 'answer': b['t'], 'accept': variants(b['t'])})
                ch = None
                if mode == 'choice':
                    ch = {'options': [dict(zip(('x', 'y'), pct(b[0] - 2, b[1] - 3))) | {'w': round((b[2] - b[0] + 4) / wpt * 100, 2), 'h': round((b[3] - b[1] + 6) / hpt * 100, 2)} for b in choice['options']], 'correct': choice['correct']}
                mt = None
                if mode == 'match':
                    mt = {'anchors': [pct(x, y) for x, y in match['anchors']], 'pairs': match['pairs']}
                no = int(n['t'])
                pid = f"{gt}-{code}-{unit_idx:02d}-{kind[0]}{rnd}-{no:02d}"
                Image.fromarray(q).save(os.path.join(outdir, 'q', pid + '.webp'), quality=72, method=4)
                Image.fromarray(a).save(os.path.join(outdir, 'a', pid + '.webp'), quality=72, method=4)
                doc = None
                if mode in ('input', 'self', 'match'):
                    try:
                        dbl = blanks if mode == 'input' and not essay else []
                        pts = match['anchors'] if mode == 'match' else []
                        doc, bpos, svgs, ppos = docbuild.build([x for x in body if x is not n and x['oy'] > 95], dbl, alld, pimgs, x0, x1, y0, y0 + hpt, C, S, lines_of, points=pts)
                        if mode == 'match':
                            if any(pp is None for pp in ppos) or len({pp['band'] for pp in ppos}) != 1:
                                doc = None
                            else:
                                mt['dots'] = ppos
                        if mode == 'input' and essay:
                            bpos = [{'answer': True} for _ in bl]
                        if doc is not None and any(bp is None for bp in bpos):
                            doc = None
                        elif doc is not None:
                            save_svgs(doc, svgs, pid)
                            for b, bp in zip(bl, bpos):
                                b['pos'] = bp
                    except Exception as e:
                        print('doc fail', pid, e, flush=True)
                        doc = None
                explain = ' '.join(s['t'] for s in tspans if s['size'] < 9.4)[:500]
                if doc is not None:
                    doc = clean_doc(doc)
                    if mode == 'self' and not blanks and '」' in explain and not re.search(r'그려|그리|색칠', body_text):
                        cz = cloze(explain)
                        if cz:
                            lines, cbl = cz
                            doc = [b for b in doc if not (b['t'] == 'line' and '|' in ''.join(t.get('s', '') for t in b['tokens']))]
                            doc.append({'t': 'frame', 'lines': lines, 'cloze': True})
                            bl = cbl; mode = 'input'
                            blanks = [{'t': b['answer']} for b in cbl]
                ctx = next((c[2] for c in contexts if c[0] <= no <= c[1]), None)
                items.append({
                    'id': pid, 'book': f'개념플러스유형 {bookname}', 'grade': '초' + gt.split('-')[0], 'term': int(gt.split('-')[1]),
                    'unit_no': unit_idx, 'unit': unit, 'kind': kind, 'round': rnd, 'no': no, 'page': pno + 1,
                    'mode': mode, 'blanks': bl, 'match': mt, 'choice': ch, 'ratio': round(q.shape[1] / q.shape[0], 4),
                    'answer': ' / '.join(b['t'] for b in blanks), 'explain': explain,
                    'text': body_text[:400], 'why': why if mode == 'self' else None, 'doc': doc, 'context': ctx,
                })
    items.sort(key=lambda it: it['id'])
    with open(os.path.join(outdir, 'items.json'), 'w', encoding='utf-8') as f:
        json.dump(items, f, ensure_ascii=False, indent=1)
    from collections import Counter
    print(gt, bookname, len(items), dict(Counter(i['mode'] for i in items)), flush=True)


if __name__ == '__main__':
    main(*sys.argv[1:6])
