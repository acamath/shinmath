import { Resend } from 'resend';
import { QUESTIONS, formatHistory } from './questions';
import { courseText } from './schedule';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** 새 상담 신청을 원장님 메일로 알림. 키가 없으면 조용히 건너뜀 */
export async function notifyNewInquiry(answers: Record<string, string | string[]>) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  if (!key || !to) return;
  const rows = QUESTIONS.filter((q) => answers[q.id])
    .map((q) => {
      const v = answers[q.id];
      return `<tr><th align="left" style="padding:6px 10px;background:#e8edf4">${esc(q.label)}</th><td style="padding:6px 10px;white-space:pre-wrap">${esc(Array.isArray(v) ? (q.type === 'history' ? formatHistory(v) : (q.type === 'course' ? v.map(courseText) : v).join(', ')) : v)}</td></tr>`;
    })
    .join('');
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  await new Resend(key).emails.send({
    from: '신수학 <onboarding@resend.dev>',
    to,
    subject: `[신수학] 새 상담 신청: ${answers.student_name} (${answers.grade})`,
    html: `<h2 style="color:#1f3a5f">새 입학 상담 신청</h2><table style="border-collapse:collapse;font-size:14px">${rows}</table><p><a href="${site}/admin">관리자 화면에서 보기</a></p>`,
  });
}
