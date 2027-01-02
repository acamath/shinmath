import { loadChildren } from '@/lib/parent-page';
import PinForm from '../solve/pin-form';
import { parentLogin, parentLogout } from './actions';
import ParentView from './parent-view';

export const dynamic = 'force-dynamic';

/** 학부모가 보는 학생 페이지. 아직 알리기 전이라 첫 화면에 버튼이 없고 시험용 학생만 열림 */
export default async function MyPage() {
  const children = await loadChildren();
  if (!children) return <PinForm title="학생 페이지" login={parentLogin} />;
  return (
    <>
      {children.map((c) => <ParentView key={c.name} child={c} />)}
      <form action={parentLogout}><button className="btn ghost small">나가기</button></form>
    </>
  );
}
