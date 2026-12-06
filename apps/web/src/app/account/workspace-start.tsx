import Link from '@/components/navigation-link';
import { LoadError } from '@/components/load-error';
import { SubmitButton } from '@/components/submit-button';
import { workspaceRoleNames, type WorkspaceInvite, type WorkspaceStartOrg } from '@/domain/workspace/first-work';

const orgPath=(org:WorkspaceStartOrg)=>'/account/organizations/'+org.id;
const patents=(org:WorkspaceStartOrg)=>orgPath(org)+'/patents';
const deadline=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeZone:'Asia/Seoul'});

export function WorkspaceStart({organizations,invitations,handoff,organizationsError,invitationError,inviteFailed,email,accept}:{
 organizations:WorkspaceStartOrg[];invitations:WorkspaceInvite[];handoff:WorkspaceStartOrg|null;
 organizationsError:boolean;invitationError:boolean;inviteFailed:boolean;email:string;accept:(data:FormData)=>Promise<void>;
}) {
 const solo=organizations.length===1?organizations[0]:null;
 const noOrg=!organizationsError&&organizations.length===0;
 return <>
  <section className="panel workspace-first-step" aria-labelledby="workspace-first">
   <p className="workspace-kicker">PAVIS WORKSPACE</p>
   <h2 id="workspace-first">{handoff?'다음 업무를 시작하세요':noOrg?'업무 공간부터 준비하세요':'어느 조직에서 일하시나요?'}</h2>
   {handoff ? <><p><strong>{handoff.name}</strong>에서 이어서 진행할 수 있습니다. 내 역할: {workspaceRoleNames[handoff.role??'']??'확인 필요'}</p>
    <div className="first-step-actions">{handoff.canWrite&&<Link href={patents(handoff)+'/register'} className="workspace-primary">특허 등록하기</Link>}
    <Link href={patents(handoff)} className={handoff.canWrite?'asset-overview-link':'workspace-primary'}>특허 목록 열기</Link></div></>
    : organizationsError ? <LoadError message="조직 목록을 확인하지 못했습니다. 새 조직을 만들기 전에 다시 확인해 주세요."/>
    : noOrg ? <><p>회사나 특허법인의 기존 공간에 합류하거나, 새 조직을 만들어 시작할 수 있습니다.</p>
      <div className="first-step-actions">
       {invitations.length>0?<a className="workspace-primary" href="#workspace-invitations">받은 초대 확인 ({invitations.length})</a>
        : !invitationError&&<a className="workspace-primary" href="#organizations">새 조직 만들기</a>}
       {invitations.length===0&&<a className="asset-overview-link" href="#workspace-invitations">초대가 보이지 않나요?</a>}
      </div></>
    : <><p>{solo?<><strong>{solo.name}</strong>의 특허 목록으로 바로 이동하세요.</>:'조직 이름과 내 역할을 확인한 뒤 업무 공간을 선택하세요.'}</p>
     <div className="first-step-actions">{solo?<Link className="workspace-primary" href={patents(solo)}>특허 목록 열기</Link>:<a className="workspace-primary" href="#organizations">내 조직 선택</a>}
     {invitations.length>0&&<a className="asset-overview-link" href="#workspace-invitations">받은 초대 ({invitations.length})</a>}</div></>}
  </section>
  {(noOrg||invitations.length>0||invitationError||inviteFailed)&&<section className="panel invite-panel workspace-invitations" id="workspace-invitations" aria-labelledby="workspace-invitations-title">
   <h2 id="workspace-invitations-title">받은 조직 초대{invitations.length>0&&<span className="count-badge">{invitations.length}건</span>}</h2>
   {inviteFailed&&<p role="alert">초대를 수락하지 못했습니다. 이미 수락했거나 초대가 만료·취소됐는지 확인해 주세요.</p>}
   {invitationError&&<LoadError message="초대 목록을 확인하지 못했습니다."/>}
   {!invitationError&&invitations.length===0&&<p>대기 중인 초대가 없습니다. 초대를 받았다면 현재 로그인한 주소{email?<> <strong>{email}</strong></>:''}가 초대 주소와 같은지 확인하세요. 주소가 맞으면 조직 관리자에게 초대 등록과 만료 여부를 확인해 달라고 요청하세요.</p>}
   {invitations.map(invite=><form action={accept} key={invite.id}><div><strong>{invite.organization_name}</strong>
    <p>{workspaceRoleNames[invite.role]??'구성원'} · {deadline.format(new Date(invite.expires_at))}까지 수락 가능</p></div>
    <input type="hidden" name="invitation" value={invite.id}/><SubmitButton pendingLabel="초대 수락 중…">초대 수락</SubmitButton></form>)}
  </section>}
 </>;
}

export function WorkspaceOrganizationRows({organizations}:{organizations:WorkspaceStartOrg[]}) {
 return <ul className="organization-list workspace-org-list">{organizations.map(org=><li className="organization-row workspace-org-row" key={org.id}>
  <div className="workspace-org-identity"><span className="org-avatar" aria-hidden="true">{Array.from(org.name)[0]}</span>
   <div className="org-name"><strong>{org.name}</strong><small>내 역할: {workspaceRoleNames[org.role??'']??'확인 필요'}</small></div>
  </div>
  <div className="workspace-org-links">
   <Link className="asset-overview-link" href={patents(org)} aria-label={org.name+' 특허 자산 보기'}>특허 자산 보기</Link>
   <details><summary>다른 업무</summary><div>
    <Link href={orgPath(org)+'/products'}>제품 자산 보기</Link>
    <Link href={orgPath(org)+'/products?revenue=missing'}>매출 미입력 제품</Link>
    <Link href={orgPath(org)}>{org.role==='admin'?'조직 관리':'조직 정보'}</Link>
   </div></details>
  </div>
 </li>)}</ul>;
}
