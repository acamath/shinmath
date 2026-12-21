import json, random
FONT = {'1':('DINPro-Medium',24.0),'2':('DINPro-Medium',24.0),'3':('DIN-Medium',21.8),'4':('DIN-Medium',21.8),'5':('DIN-Medium',20.8),'6':('DIN-Medium',21.8)}
_items = {}
BAD = {'2-2-eval-13-u1-12', '2-2-eval-13-u2-12'}
def items(sem):
    if sem not in _items:
        _items[sem] = json.load(open(f'/tmp/items/{sem}-eval/items.json'))
    return _items[sem]
def cands(sem):
    out = []
    for x in items(sem):
        if x['kind'] != 'unit' or x.get('context') or x['id'] in BAD: continue
        if not (6 <= x['no'] <= 17): continue
        if '풀이 과정' in x['text'] or '잘 틀리는' in x['text'] or '꼭 나오는' in x['text'] or '(' in x['text'][:6] and '~' in x['text'][:8]: continue
        out.append(x)
    return out
def pick(sem, n, seed, used):
    rnd = random.Random(seed)
    c = [x for x in cands(sem) if x['id'] not in used]
    units = sorted(set(x['unit_no'] for x in c))
    # spread units evenly
    sel_units = [units[round(i * (len(units) - 1) / max(1, n - 1))] if n > 1 else units[len(units)//2] for i in range(n)]
    out = []
    for u in sel_units:
        pool = [x for x in c if x['unit_no'] == u and x['id'] not in used and x not in out]
        x = rnd.choice(pool); out.append(x); used.add(x['id'])
    return out
