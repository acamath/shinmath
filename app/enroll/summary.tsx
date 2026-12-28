import { courseLines } from '@/lib/enroll';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 고른 수업: 반·요일·시간·월 수강료. waiting = 정원이 차서 대기인 반(합계에서 뺌) */
export default function CourseSummary({ courses, waiting = [] }: { courses: string[]; waiting?: string[] }) {
  const lines = courseLines(courses);
  const seated = lines.filter((c) => !waiting.includes(c.course));
  return (
    <div className="course-sum">
      {lines.map((c) => (
        <div key={c.course} className="ln">
          <span><b>{c.label}</b> <span className="nw">{c.days}</span> <span className="nw">{c.time}</span></span>
          <em>{waiting.includes(c.course) && <span className="wait">대기</span>}{won(c.fee)}</em>
        </div>
      ))}
      {seated.length > 1 && (
        <div className="ln total"><span>합계</span><em>{won(seated.reduce((t, c) => t + c.fee, 0))}</em></div>
      )}
    </div>
  );
}
