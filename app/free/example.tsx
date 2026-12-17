'use client';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import HistoryPick from '../apply/history-pick';
import SlotPick from './slot-pick';

// 예시: 홍길동, 2027년 초4, 22일 2:00~3:00 · 28일 4:00~4:30 · 30일 5:00~5:30, 초1~초3 교과
const EX_SLOTS = { '12-22': [0, 1], '12-28': [4], '12-30': [6] };
const EX_HIST = ['초1', '초2', '초3'].flatMap((g) => [`${g} 교과 1`, `${g} 교과 2`]);

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="ex-open" onClick={() => setOpen(true)}>예시</button>
      {open && createPortal(
        <div className="ex-back" onClick={() => setOpen(false)}>
          <div className="ex-box" role="dialog" aria-modal="true" aria-label="작성 예시" onClick={(e) => e.stopPropagation()}>
            <div className="ex-top">
              <b>작성 예시</b>
              <button type="button" className="btn small" onClick={() => setOpen(false)}>닫기</button>
            </div>
            <div className="ex-body" inert>
              <p className="sentence">
                <span className="nw"><span className="tok">홍길동</span> 학생은</span> <span className="nw">2027년에</span>{' '}
                <span className="nw"><span className="tok">초4</span>가 됩니다.</span>
              </p>
              <SlotPick slots={EX_SLOTS} readOnly />
              <HistoryPick label="현재까지 했던 수학공부" initial={EX_HIST} readOnly />
              <div className="field">
                <span className="label">학부모 연락처</span>
                <span className="phone3"><b>010</b><i>-</i><input type="text" value="1234" readOnly /><i>-</i><input type="text" value="5678" readOnly /></span>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
