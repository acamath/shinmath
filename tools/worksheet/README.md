# 학생별 수업자료(문제지) 만들기

교사용 PDF에서 정답 색(Separation 별색)을 흰색으로 바꾼 뒤 문제를 잘라 학생별 문제지 PDF와 정답지 PDF를 만든다.

- `lib.py` 정답 별색 지우기 · `crop.py` 문제 영역 찾기(번호 글꼴 / 최상위S 왼쪽 라벨 / 1031 스캔 동그라미)
- `pick.py`, `sel.py` 문항 고르기 · `plan.py` 학생별 구성 · `build.py`, `run.py` PDF 만들기 · `sql.py` worksheets INSERT 만들기
- 원본 PDF는 /tmp/src, 평가책 문항 정보(items.json)는 /tmp/items/<학기>-eval 에 둔다고 가정.
- QR = https://shinmath.vercel.app/w/<번호>?n=<이름>&g=<학년> → 관리자 채점 화면 /admin/w/<번호>
