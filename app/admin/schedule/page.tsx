import ScheduleTables from '../../schedule/tables';

/** 관리자 화면 안에서 보는 시간표·수강료 (일반 /schedule 과 같은 내용) */
export default function AdminSchedulePage() {
  return (
    <div className="sched" style={{ maxWidth: 640, margin: "0 auto" }}>
      <ScheduleTables />
    </div>
  );
}
