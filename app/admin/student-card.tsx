import type { ReactNode } from 'react';
import Link from 'next/link';
import { saveCard } from './student-card-actions';
import { deleteFile, deleteRecord, renewCode, saveRecord } from './page-actions';
import { LogItems, type ContactLog } from './contact-logs';
import MessageBox from './message-box';
import type { Messages } from '@/lib/messages';
import Payments, { type Payment } from './payments';
import { FileUpload, ShareCheck, type Who } from './share-check';
import type { ClassRecord } from '@/lib/class-record';
import Reveal from './reveal';
import { todayKST } from '@/lib/bookings';
import { countText, dayLines, sheetDay, shortDay, tally, totalText, weakLines, type Sheet } from '@/lib/lessons';
import { canOpen, cardLines, expireText, fileLabel, fileLive, shareKey, type CardKey, type PageExtra, type StudentCard, type StudentRecord } from '@/lib/student-page';

const EDIT: readonly (readonly [CardKey, string, string?])[] = [
  ['basic', '학교·연락처', '(학생 번호는 "학생 전화번호: 010-…"처럼 적으면 연락처 칸에 보입니다)'],
  ['study', '공부한 데까지·교재', '("(교재)"로 시작하는 줄은 교재 칸에 보입니다)'],
  ['plan', '학습목표'], ['request', '요청사항'], ['good', '총평: 잘하는 것'], ['weak', '총평: 연습할 것'], ['todo', '챙길 일 (노란 말풍선)'],
];

function RecordForm({ who, r }: { who: Who; r?: StudentRecord }) {
  return (
    <details className="no-print">
      <summary>{r ? '고치기' : '+ 수업 기록 추가'}</summary>
      <form action={saveRecord}>
        <input type="hidden" name="phone" value={who.phone} />
        <input type="hidden" name="name" value={who.name} />
        <input type="hidden" name="inquiry" value={who.inquiryId ?? ''} />
        {r && <input type="hidden" name="id" value={r.id} />}
        <label className="field"><span className="label">날짜</span><input type="date" name="day" required defaultValue={r?.day} /></label>
        <label className="field">
          <span className="label">내용 <span className="hint">(한 줄에 하나씩)</span></span>
          <textarea name="lines" defaultValue={r?.lines.join('\n')} rows={Math.max(4, (r?.lines.length ?? 0) + 1)} maxLength={4000} />
        </label>
        <div className="row">
          <button className="btn small">저장</button>
          {r && <button className="btn small ghost danger" formAction={deleteRecord} formNoValidate>삭제</button>}
        </div>
      </form>
    </details>
  );
}

/** 첫 번째 박스의 한 칸 */
const Cell = ({ title, children }: { title?: string; children: ReactNode }) => (
  <div className="sp-cell">{title && <b className="sp-label">{title}</b>}{children}</div>
);
const Fail = ({ what }: { what: string }) => <p className="muted">{what} 불러오지 못했습니다.</p>;
/** 전화번호 줄: '학생 전화번호: 010-…' → 학생. 앞에 아무 말이 없으면 학부모 */
const TEL = /^(.*?)\s*전화번호:\s*(.+)$/;
const BOOK = '(교재)';
/** 공부한 데까지 적은 줄은 위로 모음 */
const HEADS = ['(교과)', '(사고력)', '(경시)'];
const headOf = (t: string) => HEADS.findIndex((h) => t.startsWith(h));

type Day = { day: string; records: StudentRecord[]; sheets: Sheet[] };
/** 12월은 무료수업만 있던 달 */
const FREE_MONTH = '2026-12';

/** 학생 개인 페이지. 체크한 줄만 학부모화면에 보임. extra가 null이면 수업 기록을 불러오지 못한 것 */
export default function StudentCardView({ card, name, grade, phone, inquiryId, logs, record, payments, messages, extra, sheets }: {
  card: StudentCard; name: string; grade: string | null; phone: string; inquiryId?: string; logs: ContactLog[] | null; record: ClassRecord | null; payments: Payment[] | null; messages: Messages | null; extra: PageExtra | null; sheets: Sheet[] | null;
}) {
  const who = { phone, name, inquiryId };
  const today = todayKST();
  const lines = (k: (typeof EDIT)[number][0]) => cardLines(card, k);
  const check = (part: string, t: string, show?: ReactNode) => extra
    ? <ShareCheck key={`${part}${t}`} who={who} part={part} line={t} on={extra.shares.has(shareKey(part, t))}>{show}</ShareCheck>
    : <div key={`${part}${t}`} className="ln">{show ?? t}</div>;
  const checks = (part: string, items: string[]) => [...new Set(items)].map((t) => check(part, t));

  const basic = [...new Set(lines('basic'))];
  const tels = basic.filter((t) => TEL.test(t));
  const books = [...new Set(lines('study'))].filter((t) => t.startsWith(BOOK));
  const study = [...new Set(lines('study'))].filter((t) => !t.startsWith(BOOK));
  const heads = study.filter((t) => headOf(t) >= 0).sort((a, b) => headOf(a) - headOf(b));
  const todo = lines('todo');

  const graded = (sheets ?? []).filter((s) => Object.keys(s.results ?? {}).length);
  const dates = [...new Set([...(extra?.records ?? []).map((r) => r.day), ...graded.map(sheetDay)])].sort();
  const days: Day[] = dates.map((day) => ({ day, records: (extra?.records ?? []).filter((r) => r.day === day), sheets: graded.filter((s) => sheetDay(s) === day) }));
  const now = days.filter((d) => d.day.slice(0, 7) >= today.slice(0, 7));
  const past = [...new Set([...(record?.free.length ? [FREE_MONTH] : []), ...days.map((d) => d.day.slice(0, 7)).filter((m) => m < today.slice(0, 7))])].sort();

  const dayNode = (d: Day) => {
    const summary = dayLines(tally(d.sheets));
    return (
      <div className="day">
        <h3>{shortDay(d.day)}</h3>
        {summary.length > 0 && <ul>{summary.map((t) => <li key={t}>{t}</li>)}</ul>}
        <div>
          <b className="sp-label">시험지</b>
          {!d.records.some(fileLive) && <p className="muted">아직 없음</p>}
          {d.records.filter(fileLive).map((r) => (
            <div key={r.id} className="file-row">
              <ShareCheck who={who} part={`file:${r.id}`} line={r.file!} on={extra!.shares.has(shareKey(`file:${r.id}`, r.file!))}>{fileLabel(r.file!)} <small className="muted">{expireText(r.file_expires_at!)} 삭제</small></ShareCheck>
              <a className="btn ghost small no-print" href={`/my/view/${r.id}`} target="_blank">보기</a>
              <form action={deleteFile} className="no-print">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="inquiry" value={inquiryId ?? ''} />
                <button className="btn ghost small danger">지우기</button>
              </form>
            </div>
          ))}
        </div>
        {d.records.filter((r) => r.lines.length > 0 || !fileLive(r)).map((r) => (
          <details key={r.id} open={!summary.length}>
            <summary>자세히</summary>
            {checks(`rec:${r.id}`, r.lines)}
            <RecordForm key={`${r.day}${r.lines.join('\n')}`} who={who} r={r} />
          </details>
        ))}
      </div>
    );
  };
  const dayTabs = (list: Day[], label: string) => (
    <Reveal className="day-pick" label={label} items={list.map((d) => ({ key: d.day, label: shortDay(d.day), node: dayNode(d) }))} />
  );
  const counts = (list: Day[]) => {
    const rows = list.filter((d) => d.sheets.length);
    return rows.length > 0 && <ul>{rows.map((d) => <li key={d.day}>{shortDay(d.day)} {countText(tally(d.sheets))}</li>)}</ul>;
  };
  const all = tally(graded);
  const weakUnits = weakLines(all);
  const good = lines('good'), weak = lines('weak');

  return (
    <section className="student-card sp">
      <div className="card-head">
        <h2>{name}{grade && ` (${grade})`}</h2>
        <Link className="btn ghost small no-print" prefetch={false} href={`/admin/cards/view?${new URLSearchParams({ phone, name })}`}>학부모화면</Link>
      </div>
      {!extra && <p className="error">체크와 수업 기록을 불러오지 못했습니다.</p>}
      <div className="sp-top">
        <div className="sp-box">
          <Cell>{basic.filter((t) => !TEL.test(t)).map((t) => check('basic', t, t.replace(/(\S)\s+\d학년 \(\d{4}년\)$/, '$1')))}</Cell>
          <Cell>
            {!record ? <Fail what="수업 신청을" /> : record.regular.length ? checks('regular', record.regular) : <p className="muted">정규수업 신청 없음</p>}
            <Payments payments={payments} who={who} today={today} />
          </Cell>
          <Cell>{books.length ? checks('study', books) : <div className="ln muted">{BOOK} 아직 없음</div>}</Cell>
          <Cell>
            {checks('study', heads)}
            {!study.length && <p className="muted">(교과) 아직 모름</p>}
            {study.length > heads.length && <div className="sp-sub">{checks('study', study.filter((t) => headOf(t) < 0))}</div>}
          </Cell>
          <Cell><div className="ln">(학습목표)</div>{lines('plan').length ? checks('plan', lines('plan')) : <p className="muted">아직 없음</p>}</Cell>
          {lines('request').length > 0 && <Cell><div className="ln">(요청사항)</div>{[...new Set(lines('request'))].map((t) => <div key={t} className="ln">{t}</div>)}</Cell>}
          <Cell>
            {tels.map((t) => { const [, label, tel] = t.match(TEL)!; return check('basic', t, <>({label || '학부모'}) <a href={`tel:${tel.replace(/\D/g, '')}`}>{tel}</a></>); })}
            {!tels.length && <div className="ln">(학부모) <a href={`tel:${phone}`}>{phone.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3')}</a></div>}
            {extra && canOpen({ phone, name, grade }) && (
              <form action={renewCode} className="code-form no-print">
                <input type="hidden" name="phone" value={phone} />
                <input type="hidden" name="inquiry" value={inquiryId ?? ''} />
                <span>(학부모 번호) {extra.code && <b>{extra.code}</b>}</span>
                <button className="btn ghost small">{extra.code ? '새 번호로 바꾸기' : '번호 만들기'}</button>
              </form>
            )}
          </Cell>
          <Cell>
            {/* messages가 null이면 불러오지 못한 것. 저장된 글을 빈 글로 덮어쓰지 않게 칸을 열지 않음 */}
            <div className="no-print">{!messages ? <Fail what="문자를" /> : <MessageBox phone={phone} name={name} inquiryId={inquiryId} messages={messages} />}</div>
            {!logs ? <Fail what="연락 기록을" /> : logs.length > 0 && <details><summary>연락 기록 {logs.length}</summary><LogItems logs={logs} /></details>}
          </Cell>
        </div>
        {todo.length > 0 && <aside className="bubble" aria-label="챙길 일"><ul>{todo.map((t, i) => <li key={i}>{t}</li>)}</ul></aside>}
      </div>
      <details className="no-print sp-edit">
        <summary>내용 고치기</summary>
        <form action={saveCard}>
          <input type="hidden" name="phone" value={phone} />
          <input type="hidden" name="name" value={name} />
          <input type="hidden" name="inquiry" value={inquiryId ?? ''} />
          {EDIT.map(([k, label, hint]) => (
            <label key={k} className="field">
              <span className="label">{label} {hint && <span className="hint">{hint}</span>}</span>
              <textarea name={k} defaultValue={lines(k).join('\n')} rows={Math.max(3, lines(k).length + 1)} maxLength={2000} />
            </label>
          ))}
          <button className="btn">저장</button>
        </form>
      </details>

      <h2 className="only">수업내용</h2>
      <div className="sp-box sp-lesson">
        <Cell>
          {now.length ? dayTabs(now, '이번 달 수업 날짜') : <p className="muted">{Number(today.slice(5, 7))}월 수업 기록이 아직 없습니다.</p>}
          {extra && <div className="sp-add no-print"><FileUpload who={who} /><RecordForm key={extra.records.length} who={who} /></div>}
        </Cell>
        <Cell title="채점">{!sheets ? <Fail what="채점을" /> : counts(now) || <p className="muted">{Number(today.slice(5, 7))}월 채점이 아직 없습니다.</p>}
          {all.solved > 0 && <p>{totalText(all)}</p>}</Cell>
        <Cell title="총평">
          {(good.length > 0 || weak.length > 0 || weakUnits.length > 0) && (
            <ul className="sp-view">
              {good.length > 0 && <li>(잘하는 것)<div>{checks('good', good)}</div></li>}
              {(weak.length > 0 || weakUnits.length > 0) && <li>(연습할 것)<div>{weakUnits.map((t) => <div key={t} className="ln">{t}</div>)}{checks('weak', weak)}</div></li>}
            </ul>
          )}
          {!good.length && !weak.length && !weakUnits.length && <p className="muted">아직 없음</p>}
        </Cell>
        <Cell title="과거 데이터">
          {past.length ? (
            <Reveal className="day-pick" label="지난 수업" items={past.map((m) => {
              const list = days.filter((d) => d.day.startsWith(m));
              return {
                key: m,
                label: m === FREE_MONTH ? '무료수업' : `${m.slice(0, 4) === today.slice(0, 4) ? '' : `${m.slice(0, 4)}년 `}${Number(m.slice(5))}월`,
                node: (
                  <div className="past">
                    {m === FREE_MONTH && record && record.free.length > 0 && <ul>{record.free.map((t) => <li key={t}>{t}</li>)}</ul>}
                    {list.length > 0 && dayTabs(list, '수업 날짜')}
                    {counts(list)}
                  </div>
                ),
              };
            })} />
          ) : <p className="muted">아직 없음</p>}
        </Cell>
      </div>
    </section>
  );
}
