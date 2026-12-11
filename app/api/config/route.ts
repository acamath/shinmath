// PC 양식 프로그램의 '사진 받기'가 접속 주소를 알아내는 곳. (둘 다 원래 공개되는 값)
export function GET() {
  return Response.json({ url: process.env.NEXT_PUBLIC_SUPABASE_URL, anon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY });
}
