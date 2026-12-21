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
import copy
names = [x['name'] for x in plan]
a = copy.deepcopy(plan[names.index('김민호')]); a['name'] = '김승찬'; a['grade'] = '초5'
b = copy.deepcopy(plan[names.index('양소은')]); b['name'] = '김윤찬'; b['grade'] = '초2'
b['parts'] = [(p, ('초1' if p == '사고력' else r), x) for p, r, x in b['parts']]
plan = plan + [a, b]
REP = {'김가린': {12: dict(book='개념플러스유형 평가책', grade='초3', term=2, unit='5. 들이와 무게', page=38, no='3-2-eval-05-u2-13', answer='사탕 상자/850g')},
       '양소은': {8: dict(book='개념플러스유형 평가책', grade='초2', term=2, unit='2. 곱셈구구', page=12, no='2-2-eval-04-u1-18', answer='4개')}}
def IT(i, ans):
    it = json.load(open(f'/tmp/items/{i[:3]}-eval/items.json')); x = [y for y in it if y['id'] == i][0]
    return dict(book=x['book'], grade=x['grade'], term=x['term'], unit=x['unit'], page=x['page'], no=i, answer=ans)
REP['김가린'][8] = IT('2-2-eval-02-u1-17', '30개')
REP['안다연'] = {1: IT('1-1-eval-01-u1-16', '1,2,3,4'), 2: IT('1-1-eval-01-u2-05', '0'), 12: IT('3-1-eval-05-u2-05', '150')}
REP['김윤찬'] = REP['양소은']
ANS = {'김민호': {9: '36<4□', 11: '4995', 12: '2,3,4,3,4,5,4'}, '양소은': {9: '13번', 10: '11', 11: '25,45,65,85', 12: '다'}}
ANS['김승찬'] = ANS['김민호']; ANS['김윤찬'] = ANS['양소은']
rows = []
for i, s in enumerate(plan, 1):
    code = f'261221-{i:02d}'; items = []; no = 0
    for part, rng, its in s['parts']:
        for it in its:
            no += 1; src = it['src']
            items.append(dict(no=no, part=part, book=src['book'], grade=src.get('grade'), term=src.get('term'), unit=src.get('unit'),
                              page=src.get('page'), num=src.get('no'), round=src.get('round'), answer=ext_answer(it)))
            r = REP.get(s['name'], {}).get(no)
            if r: items[-1].update(r); items[-1]['num'] = r['no']; items[-1].pop('no'); items[-1]['no'] = no
            if no in ANS.get(s['name'], {}): items[-1]['answer'] = ANS[s['name']][no]
    title = '12월 무료수업 · ' + ' + '.join(f'{p} {r} {len(x)}문항' for p, r, x in s['parts'])
    rows.append(f"({q(code)}, {q(s['name'])}, {q(s['grade'])}, {q(title)}, {q(json.dumps(items, ensure_ascii=False))}::jsonb, {no})")
    print(code, s['name'], sum(1 for x in items if x['answer']), '/', no, 'answers')
sql = open('/tmp/ws/schema_head.sql').read() + "\ninsert into public.worksheets (code, student_name, grade, title, items, total) values\n" + ',\n'.join(rows) + "\non conflict (code) do update set student_name = excluded.student_name, grade = excluded.grade, title = excluded.title, items = excluded.items, total = excluded.total;\n"
open(sys.argv[1], 'w').write(sql)
