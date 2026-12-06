import './workspace-start.css';
import { SubmitButton } from '@/components/submit-button';
import { redirect } from 'next/navigation';
import Link from '@/components/navigation-link';
import { createClient } from '@/lib/supabase/server';
import { canPerformOrganizationAction } from '@/domain/organizations/authorization';
import { findWorkspaceHandoff, type WorkspaceInvite } from '@/domain/workspace/first-work';
import { createOrganization, acceptInvitation, restoreOrganization } from './actions';
import { OrganizationCreate } from './organization-create';
import { AssetOverview } from './asset-overview';
import { WorkspaceOrganizationRows, WorkspaceStart } from './workspace-start';

export default async function Account({searchParams}:{
 searchParams:Promise<{error?:string;created?:string;joined?:string;invite_error?:string;deleted?:string;restored?:string;restore_error?:string}>
}) {
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)redirect('/login');
 const [params,reviewResult,inviteResult,deletedResult,orgResult,memberResult]=await Promise.all([
  searchParams,supabase.rpc('is_revenue_reviewer'),supabase.rpc('my_organization_invitations'),supabase.rpc('deleted_organizations'),
  supabase.from('organizations').select('id,name').order('created_at').order('id'),
  supabase.from('organization_members').select('organization_id,role,status').eq('user_id',user.id).eq('status','active'),
 ]);
 const invitations=(inviteResult.data??[]) as WorkspaceInvite[];
 const deletedOrganizations=(deletedResult.data??[]) as {id:string;name:string;expires_at:string}[];
 const memberships=new Map((memberResult.data??[]).map(member=>[member.organization_id,member]));
 const organizations=(orgResult.data??[]).map(org=>{
  const member=memberships.get(org.id);
  return {...org,role:member?.role??null,canWrite:canPerformOrganizationAction(member?.role,member?.status,'asset.write')};
 });
 const handoff=findWorkspaceHandoff(organizations,params.created,params.joined);
 const orgError=!!orgResult.error,inviteError=!!inviteResult.error;
 return <main className="dashboard workspace-start-dashboard">
  <div className="dashboard-heading"><div><p className="workspace-kicker">PAVIS WORKSPACE</p><h1>내 업무 공간</h1><p>조직별 특허와 제품 자산을 관리하세요.</p></div>
   <span className="account-pill">{user.email}</span>
  </div>
  {(params.joined||params.created||params.deleted||params.restored)&&<p className="dashboard-message" role="status">
   {params.joined?'조직 초대를 수락했습니다.':params.deleted?'조직을 삭제했습니다. 30일 이내에 복구할 수 있습니다.':params.restored?'조직을 복구했습니다.':'조직을 만들었습니다.'}</p>}
  {(params.error||params.restore_error||deletedResult.error)&&<p className="dashboard-message error" role="alert">정보를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.</p>}
  <div className="dashboard-grid"><div className="dashboard-main">
   <WorkspaceStart organizations={organizations} invitations={invitations} handoff={handoff} organizationsError={orgError}
    invitationError={inviteError} inviteFailed={!!params.invite_error} email={user.email??''} accept={acceptInvitation}/>
   <section className="panel organizations-panel" id="organizations" aria-labelledby="workspace-orgs-title">
    <div className="panel-heading"><div><span className="section-icon" aria-hidden="true">▦</span><div>
     <h2 id="workspace-orgs-title">나의 조직</h2><p>특허와 제품은 등록한 조직의 공간에서 관리합니다.</p>
    </div></div>{!orgError&&<span className="count-badge">{organizations.length}개</span>}</div>
    {orgError ? <p>조직 목록을 확인할 수 없습니다.</p> : <>
     {!!memberResult.error&&<p role="status">내 역할을 확인하지 못했습니다. 등록·관리 권한은 조직 관리자에게 문의하세요.</p>}
     {organizations.length>0&&<WorkspaceOrganizationRows organizations={organizations}/>}
     <OrganizationCreate action={createOrganization} initiallyOpen={organizations.length===0&&invitations.length===0&&!inviteError}/>
    </>}
   </section>
   {organizations.length>0&&<AssetOverview supabase={supabase}/>}
   {deletedOrganizations.length>0&&<section className="panel invite-panel"><h2>삭제된 조직</h2>
    <p>삭제한 본인만 30일 이내에 복구할 수 있습니다.</p>
    {deletedOrganizations.map(org=><form action={restoreOrganization} key={org.id}><div><strong>{org.name}</strong>
     <p>{new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'}).format(new Date(org.expires_at))}까지 복구 가능</p>
    </div><input type="hidden" name="record" value={org.id}/><SubmitButton>조직 복구</SubmitButton></form>)}
   </section>}
  </div><aside className="dashboard-side">
   <section className="panel guide-panel"><span className="section-icon sky" aria-hidden="true">✦</span><h2>첫 업무 안내</h2>
    <ol><li><span>1</span><div><strong>조직에 합류하거나 만들기</strong><small>이미 초대받았다면 새 조직을 만들 필요가 없습니다.</small></div></li>
      <li><span>2</span><div><strong>특허를 찾거나 등록하기</strong><small>관리자와 IP 관리자는 특허를 등록할 수 있습니다.</small></div></li>
      <li><span>3</span><div><strong>거래에 필요한 정보만 공개하기</strong><small>특허 등록만으로 IP 거래 목록에 올라가지 않습니다.</small></div></li>
    </ol>
   </section>
   {reviewResult.data&&<section className="panel organizations-panel"><h2>운영자 검토</h2><p>사용자가 제출한 매출 검토 요청을 확인합니다.</p><Link className="asset-overview-link" href="/account/revenue-review">제품 매출 검토</Link></section>}
  </aside></div>
 </main>;
}
