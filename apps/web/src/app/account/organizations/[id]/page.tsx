import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { SubmitButton } from '@/components/submit-button';
import Link from '@/components/navigation-link';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { notFound,redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { canPerformOrganizationAction } from '@/domain/organizations/authorization';
import { memberRoles,organizationRoleLabel,type Invitation,type Member } from '@/domain/organizations/member-workspace';
import { updateMember,createInvitation,revokeInvitation,deleteOrganization } from './actions';
import { MemberWorkspace,InvitationWorkspace } from './member-workspace';
import { CommunityCompanySettings } from './community-settings';
import { setCommunityCompanyName } from './community-settings-action';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default async function Organization({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<{error?:string;updated?:string;invited?:string;revoked?:string;invite_error?:string;delete_error?:string;community_saved?:string;community_error?:string}>;
}) {
 const {id}=await params;
 if(!uuid.test(id))notFound();
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect('/login');
 const [{data:organization},{data:membership}]=await Promise.all([
  supabase.from('organizations').select('id,name').eq('id',id).maybeSingle(),
  supabase.from('organization_members').select('role,status').eq('organization_id',id).eq('user_id',user.id).maybeSingle(),
 ]);
 if(!organization)notFound();
 const isAdmin=canPerformOrganizationAction(membership?.role,membership?.status,'members.manage');
 const [result,inviteResult,communityResult,flags]=await Promise.all([
  isAdmin?supabase.rpc('list_organization_members',{p_org:id}).select('user_id,email,role,status'):null,
  isAdmin?supabase.rpc('list_organization_invitations',{p_org:id}):null,
  isAdmin?supabase.rpc('community_settings',{p_organization_id:id}).maybeSingle():null,
  searchParams,
 ]);
 const community=communityResult?.data as {can_manage?:unknown;allow_company_name?:unknown}|null|undefined;
 const members=(Array.isArray(result?.data)?result.data:[]) as Member[];
 const invitations=(Array.isArray(inviteResult?.data)?inviteResult.data:[]) as Invitation[];
 return <main className="auth-page"><Link href="/account" className="logo">◈ <span>PAVIS</span></Link><div className="auth-card">
  <WorkspacePageHeader kind="organization" context="관리" title={organization.name}/>
  <p>내 역할: {organizationRoleLabel(membership?.role)}</p>
  <Link href={`/account/organizations/${id}/patents`}>특허 자산 보기</Link>
  {flags.delete_error&&<p className="form-message" role="alert">{flags.delete_error==='not_empty'?'조직에 다른 구성원, 초대 기록, 특허·제품·패밀리·포트폴리오 또는 휴지통 기록이 있어 삭제할 수 없습니다.':'조직을 삭제하지 못했습니다. 권한과 상태를 확인해 주세요.'}</p>}
  {flags.invited&&<p className="form-message" role="status">초대가 등록되었습니다. 초대받은 분에게 PAVIS 주소를 직접 전달해 주세요.</p>}
  {flags.revoked&&<p className="form-message" role="status">초대를 취소했습니다.</p>}
  {flags.invite_error&&<p className="form-message" role="alert">초대를 처리하지 못했습니다. 이메일과 기존 초대 상태를 확인해 주세요.</p>}
  {flags.updated&&<p className="form-message" role="status">구성원 권한을 변경했습니다.</p>}
  {flags.error&&<p className="form-message" role="alert">변경하지 못했습니다. 입력과 권한을 확인해 주세요. 마지막 활성 관리자 해제 또는 비활성화는 제한됩니다.</p>}
  {isAdmin?<><Link href={`/account/organizations/${id}/audit`}>활동 이력 보기</Link>
   <CommunityCompanySettings organization={id} allowed={community?.allow_company_name===true}
    failed={!!communityResult?.error||community?.can_manage!==true||typeof community?.allow_company_name!=='boolean'}
    saved={flags.community_saved==='1'} saveFailed={flags.community_error==='1'} action={setCommunityCompanyName}/>
   {result?.error?<p className="form-message" role="alert">구성원 목록을 불러오지 못했습니다.</p>
    :<MemberWorkspace key={id+':'+user.id} org={id} account={user.id} members={members} save={updateMember}/>}
   <h2>구성원 초대</h2>
   <p>초대는 7일 동안 유효합니다. 메일은 자동 발송되지 않으므로 상대방에게 PAVIS 주소를 직접 전달해 주세요. 초대받은 이메일로 가입 및 로그인한 뒤 수락할 수 있습니다.</p>
   <form action={createInvitation}><input type="hidden" name="organization" value={id}/>
    <label>이메일<input name="email" type="email" maxLength={254} required/></label>
    <label>역할<select name="role" defaultValue="viewer">{Object.entries(memberRoles).filter(([role])=>role!=='admin').map(([role,label])=><option key={role} value={role}>{label}</option>)}</select></label>
    <SubmitButton>초대 등록</SubmitButton>
   </form>
   {inviteResult?.error?<p className="form-message" role="alert">초대 이력을 불러오지 못했습니다.</p>
    :<InvitationWorkspace key={id+':'+user.id} org={id} invitations={invitations} asOf={new Date().getTime()} revoke={revokeInvitation}/>}
   <h2>조직 삭제</h2>
   <p>다른 구성원과 초대 기록, 특허·제품 자산 및 휴지통 기록이 없는 조직만 삭제할 수 있습니다. 삭제한 조직은 나의 조직에서 30일 이내에 복구할 수 있습니다.</p>
   <p>이 조직 소속으로 작성한 커뮤니티 글·댓글과 해당 글에 달린 댓글은 영구 삭제됩니다. 조직을 복구해도 되돌릴 수 없습니다.</p>
   <form action={deleteOrganization}><input type="hidden" name="organization" value={id}/>
    <ConfirmSubmit message={`조직 “${organization.name}”을 삭제할까요? 삭제 후 30일 이내에 나의 조직에서 복구할 수 있습니다.`}>조직 삭제</ConfirmSubmit>
   </form>
  </>:<p>구성원 관리는 조직 관리자에게 문의해 주세요.</p>}
  <Link href="/account">내 조직으로</Link>
 </div></main>;
}
