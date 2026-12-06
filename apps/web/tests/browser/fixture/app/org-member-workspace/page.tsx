import '../../../../../src/app/workspace-lightning.css';
import {MemberWorkspace,InvitationWorkspace} from '../../../../../src/app/account/organizations/[id]/member-workspace';
export default function Page(){
 async function fixtureAction(){'use server';}
 const asOf=Date.parse('2026-12-06T15:00:00Z');
 const members=[
  {user_id:'a',email:'owner@example.invalid',role:'admin',status:'active'},
  {user_id:'b',email:'portfolio.owner@example.invalid',role:'viewer',status:'active'},
  {user_id:'c',email:'past.owner@example.invalid',role:'viewer',status:'inactive'},
 ];
 const invitations=[
  {id:'p',email:'pending.audit@example.invalid',role:'viewer',status:'pending',expires_at:'2026-12-06T15:59:00Z'},
  {id:'a',email:'accepted.audit@example.invalid',role:'ip_manager',status:'accepted',expires_at:'2026-12-06T16:00:00Z'},
  {id:'e',email:'expired.audit@example.invalid',role:'viewer',status:'pending',expires_at:'2026-12-06T14:00:00Z'},
 ];
 return <main className="workspace"><div className="workspace-content"><div className="auth-card">
  <p>가상 테스트 데이터 / 조직 구성원·초대</p>
  <MemberWorkspace org="synthetic" account="a" members={members} save={fixtureAction}/>
  <InvitationWorkspace org="synthetic" invitations={invitations} asOf={asOf} revoke={fixtureAction}/>
 </div></div></main>;
}
