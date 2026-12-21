import json, sys
sys.path.insert(0, '/tmp/ws')
import sel as S
def T(book, page, idx, unit, top=60):
    x0, x1 = (58, 78) if '초급' in book else (35, 75)
    return S.think(book, page, idx, x0, x1, unit, top=100 if '초급' in book else top)
students = []
def add(name, grade, parts):
    students.append(dict(name=name, grade=grade, parts=parts))
# 1 조건호
add('조건호', '초5', [
  ('교과', '중1 전체', S.middle('중1-1',0,1,11)+S.middle('중1-1',1,1,12)+S.middle('중1-1',3,1,13)+S.middle('중1-1',5,1,14)
                    +S.middle('중1-2',0,1,15)+S.middle('중1-2',2,1,16)+S.middle('중1-2',4,1,17)+S.middle('중1-2',6,1,18)),
  ('심화', '초5, 초6', S.sang('5-1',2,21)+S.sang('5-2',2,22)+S.sang('6-1',2,23)+S.sang('6-2',2,24))])
add('안서호', '초6', [
  ('교과', '중1 1학기', S.middle('중1-1',0,2,31)+S.middle('중1-1',1,2,32)+S.middle('중1-1',2,1,33)+S.middle('중1-1',3,1,34)+S.middle('중1-1',4,1,35)+S.middle('중1-1',5,1,36)),
  ('심화', '초6', S.sang('6-1',4,37)+S.sang('6-2',4,38))])
add('김가린', '초3', [
  ('교과', '초1~초3', sum([S.kyogwa(s,2,40+i) for i,s in enumerate(['1-1','1-2','2-1','2-2','3-1','3-2'])],[]))])
add('김규민', '중1', [
  ('교과', '중1 1학기', sum([S.middle('중1-1',c,2,50+c) for c in range(6)],[])),
  ('심화', '초6', S.sang('6-1',5,57)+S.sang('6-2',5,58))])
add('김민호', '초3', [
  ('교과', '초1~초5 1학기', sum([S.kyogwa(s,1,60+i) for i,s in enumerate(['1-2','2-1','2-2','3-1','3-2','4-1','4-2','5-1'])],[])),
  ('사고력', '초1~초4', [T('Pre A',25,1,'수의 순서와 크기 비교'), T('Pre B',16,1,'모양 만들기'), T('초급 A',15,0,'숫자 카드로 수 만들기'), T('초급 A',25,1,'수 배치하기')])])
add('양소은', '초3', [
  ('교과', '초1~초2', sum([S.kyogwa(s,2,70+i) for i,s in enumerate(['1-1','1-2','2-1','2-2'])],[])),
  ('사고력', '초1~초2', [T('Pre A',16,0,'수와 숫자'), T('Pre A',17,0,'수와 숫자'), T('Pre A',25,0,'수의 순서와 크기 비교'), T('Pre B',24,0,'쌓기나무로 만든 모양')])])
add('안다연', '초3', [
  ('교과', '초1~초3 1학기', S.kyogwa('1-1',2,80)+S.kyogwa('1-2',2,81)+S.kyogwa('2-1',3,82)+S.kyogwa('2-2',2,83)+S.kyogwa('3-1',3,84))])
json.dump(students, open('/tmp/ws/plan.json','w'), ensure_ascii=False, indent=1)
for s in students: print(s['name'], [(p[0], len(p[2])) for p in s['parts']])
