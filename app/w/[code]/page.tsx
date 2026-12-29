import { redirect } from 'next/navigation';

/** 문제지 QR 주소. QR의 번호는 스캔한 답안지를 학생별로 나눌 때 쓰고, 휴대폰으로 찍으면 첫 화면으로 보냄 */
export default function WorksheetQr() {
  redirect('/');
}
