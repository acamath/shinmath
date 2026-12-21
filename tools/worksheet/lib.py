import pymupdf, re
KEEP = {'Black','All','None','Cyan','Magenta','Yellow'}
WHITE = '[ /Separation /T /DeviceRGB << /FunctionType 2 /N 1 /Domain [0 1] /C0 [1 1 1] /C1 [1 1 1] >> ]'
SEP = re.compile(r'^\[\s*/Separation\s*/([^\s/\[\]<>()]+)')
def _fix_csdict(d, x, path):
    t, v = d.xref_get_key(x, path)
    if t == 'xref':
        cx = int(v.split()[0]); base = cx; keys = d.xref_get_keys(cx); get = lambda k: d.xref_get_key(cx, k); setk = lambda k, s: d.xref_set_key(cx, k, s)
    elif t == 'dict':
        keys = re.findall(r'/([A-Za-z0-9_]+)\s*\[', v)
        get = lambda k: d.xref_get_key(x, path + '/' + k); setk = lambda k, s: d.xref_set_key(x, path + '/' + k, s)
    else:
        return 0
    n = 0
    for k in keys:
        kt, kv = get(k)
        s = kv
        if kt == 'xref':
            ox = int(kv.split()[0]); s = d.xref_object(ox, compressed=True)
            m = SEP.match(s)
            if m and m.group(1) not in KEEP:
                d.update_object(ox, WHITE); n += 1
            continue
        m = SEP.match(s or '')
        if m and m.group(1) not in KEEP:
            setk(k, WHITE); n += 1
    return n
def open_clean(path):
    d = pymupdf.open(path)
    n = 0
    for x in range(1, d.xref_length()):
        try:
            o = d.xref_object(x, compressed=True)
        except Exception:
            continue
        m = SEP.match(o)
        if m and m.group(1) not in KEEP:
            d.update_object(x, WHITE); n += 1; continue
        if '/ColorSpace' in o and o.startswith('<<'):
            for path in ('Resources/ColorSpace', 'ColorSpace'):
                try: n += _fix_csdict(d, x, path)
                except Exception: pass
    return d
