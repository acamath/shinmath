import { WORKBOOK_LEVELS, type Series } from '@/lib/workbook-levels';
import CardTabs from '../cards/tabs';

function SeriesTable({ s }: { s: Series }) {
  const n = s.cols.length;
  return (
    <section className="lv-box">
      <h2>{s.name}{s.note && <small>{s.note}</small>}</h2>
      <table className="lv">
        <thead>
          <tr><th />{s.cols.map((c, i) => <th key={i}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {s.books.map((k) => (
            <tr key={k.name}>
              <th>{k.name}</th>
              <td colSpan={n}><i style={{ marginLeft: `${(k.from / n) * 100}%`, width: `${((k.to - k.from) / n) * 100}%` }} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** 문제집 수준표: 출판사가 문제집 뒷면에 실은 수준 안내를 초·중·고 탭으로 */
export default function Books() {
  return (
    <>
      <h1 className="page">문제집 수준표</h1>
      <CardTabs label="학교급" items={WORKBOOK_LEVELS.map((g) => ({
        key: g.school, name: g.school, grade: null,
        card: <div className="lv-list">{g.series.map((s) => <SeriesTable key={s.name} s={s} />)}</div>,
      }))} />
    </>
  );
}
