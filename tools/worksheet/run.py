import json, sys, urllib.parse
sys.path.insert(0, '/tmp/ws')
import build
plan = json.load(open('/tmp/ws/plan.json'))
out = sys.argv[1]
import os; os.makedirs(out, exist_ok=True)
for i, s in enumerate(plan, 1):
    st = dict(name=s['name'], grade=s['grade'], parts=[dict(part=p[0], range=p[1], items=p[2]) for p in s['parts']])
    code = f'261221-{i:02d}'
    url = 'https://shinmath.vercel.app/w/' + code + '?' + urllib.parse.urlencode({'n': s['name'], 'g': s['grade']})
    d = build.build(st, url, code); d.save(f"{out}/{s['name']} 무료수업 261221.pdf", garbage=3, deflate=True)
    a = build.build(st, url, code, answer=True); a.save(f"{out}/{s['name']} 무료수업 261221 정답.pdf", garbage=3, deflate=True)
    print(s['name'], d.page_count, a.page_count)
