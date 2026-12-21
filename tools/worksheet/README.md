# 학생별 수업자료(문제지) 만들기

교사용 PDF에서 정답 색(Separation 별색)을 흰색으로 바꾼 뒤 문제를 잘라 학생별 문제지 PDF와 정답지 PDF를 만든다.

- `lib.py` 정답 별색 지우기 · `crop.py` 문제 영역 찾기(번호 글꼴 / 최상위S 왼쪽 라벨 / 1031 스캔 동그라미)
- `pick.py`, `sel.py` 문항 고르기 · `plan.py` 학생별 구성 · `build.py`, `run.py` PDF 만들기 · `sql.py` worksheets INSERT 만들기
- 원본 PDF는 /tmp/src, 평가책 문항 정보(items.json)는 /tmp/items/<학기>-eval 에 둔다고 가정.
- QR = https://shinmath.vercel.app/w/<번호>?n=<이름>&g=<학년> → 관리자 채점 화면 /admin/w/<번호>

## 조판 방식 (12-21 확정, typeset/)

원본을 캡처하지 않고 문제 글을 새로 적어 조판합니다. 그림만 정답 별색을 지운 교사용 PDF에서 잘라 씁니다.

- `make.py 이름 학년 코드 spec.py out.pdf`: 문제지. spec.py의 `S` 목록(text, choices, cols, fig, rect, scale, table, mathbox, html, svg, img, ans='paren')을 HTML+KaTeX(Pretendard)로 짜서 Playwright로 PDF를 만듭니다. 숫자·단위·점 이름은 자동으로 LaTeX가 됩니다.
- `graph.py`: 도수분포다각형·꺾은선그래프를 SVG로 새로 그림.
- `ans.py 이름 학년 코드 out.pdf`: 정답지(교사용 원본 조각 + 사고력은 직접 적은 답).
- 첫 쪽 머리: 로고 | 이름·학년·점수 표 | QR. 날짜 칸 없음(QR 처음 찍은 날 = 수업 날짜).
- spec 파일은 출판사 문제 글이라 저장소에 넣지 않습니다.
