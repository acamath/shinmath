export type Draft = { body: string; images: string[] };
export type Message = Draft & { id: string; phone: string; student_name: string; sent_at: string | null };
/** 한 학생의 쓰는 중인 글과 보낸 문자(최근 것부터) */
export type Messages = { draft: Draft; sent: Message[] };

export const MESSAGE_COLS = 'id, phone, student_name, body, images, sent_at';
export const MESSAGE_BUCKET = 'messages';
export const MAX_IMAGES = 5;
export const IMAGE_NAME = /^[0-9a-f-]{36}\.jpg$/;

export function messagesOf(all: Message[], phone: string, name: string): Messages {
  const mine = all.filter((m) => m.phone === phone && m.student_name === name);
  const d = mine.find((m) => !m.sent_at);
  return { draft: { body: d?.body ?? '', images: d?.images ?? [] }, sent: mine.filter((m) => m.sent_at) };
}
