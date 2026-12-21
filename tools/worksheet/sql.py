import json, sys, pymupdf, re
sys.path.insert(0, '/tmp/ws')
import crop
plan = json.load(open('/tmp/ws/plan.json'))
def ext_answer(it):
    if it['answer']: return it['answer'].replace(' / ', '/')
    if it['kind'] != 'label' and '파워' not in it['key']: return ''
    pg = crop.doc(it['key'])[it['page']]; c = pymupdf.Rect(it['clip'])
    out = []
    for b in pg.get_text('dict', clip=c)['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                t = s['text'].strip()
                if s['color'] != 0xffffff or not t: continue
                if t.startswith('풀이') or s['size'] < 9.5: return fin(out)
                out.append(t)
    return fin(out)
def fin(out):
    a = ' '.join(out)
    return '' if ('`' in a or len(a) > 30) else a
def q(s): return "'" + str(s).replace("'", "''") + "'"
rows = []
for i, s in enumerate(plan, 1):
    code = f'261221-{i:02d}'; items = []; no = 0
    for part, rng, its in s['parts']:
        for it in its:
            no += 1; src = it['src']
            items.append(dict(no=no, part=part, book=src['book'], grade=src.get('grade'), term=src.get('term'), unit=src.get('unit'),
                              page=src.get('page'), num=src.get('no'), round=src.get('round'), answer=ext_answer(it)))
    title = '12월 무료수업 · ' + ' + '.join(f'{p} {r} {len(x)}문항' for p, r, x in s['parts'])
    rows.append(f"({q(code)}, {q(s['name'])}, {q(s['grade'])}, {q(title)}, {q(json.dumps(items, ensure_ascii=False))}::jsonb, {no})")
    print(code, s['name'], sum(1 for x in items if x['answer']), '/', no, 'answers')
sql = open('/tmp/ws/schema_head.sql').read() + "\ninsert into public.worksheets (code, student_name, grade, title, items, total) values\n" + ',\n'.join(rows) + "\non conflict (code) do update set student_name = excluded.student_name, grade = excluded.grade, title = excluded.title, items = excluded.items, total = excluded.total;\n"
open(sys.argv[1], 'w').write(sql)
