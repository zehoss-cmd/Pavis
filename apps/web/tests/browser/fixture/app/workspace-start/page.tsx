import '../../../../../src/app/workspace-lightning.css';
import '../../../../../src/app/account/workspace-start.css';
import { WorkspaceOrganizationRows,WorkspaceStart } from '../../../../../src/app/account/workspace-start';
import { OrganizationCreate,type OrganizationCreateResponse } from '../../../../../src/app/account/organization-create';

async function mockCreate(_state:OrganizationCreateResponse,form:FormData):Promise<OrganizationCreateResponse>{
 'use server';
 return {error:String(form.get('name')).trim()?'조직을 만들지 못했습니다. 입력한 이름을 확인하고 다시 시도해 주세요.':'공백을 제외한 조직 이름을 1~120자로 입력하세요.'};
}
async function mockAccept(_data:FormData){'use server';}
const admin={id:'7da28a36-578d-41d5-a2e3-bcc063a75540',name:'연구 기업',role:'admin',canWrite:true};
const reader={id:'79d34922-4ef1-4d42-8117-1362e3dcd33a',name:'가상 특허법인',role:'viewer',canWrite:false};
export default async function Page({searchParams}:{searchParams:Promise<{case?:string}>}){
 const active=(await searchParams).case??'empty';
 const invitations=active==='invite'?[{id:'example',organization_name:'가상 특허법인',role:'viewer',expires_at:'2030-01-01T00:00:00Z'}]:[];
 const orgs=active==='handoff'?[admin,reader]:active==='admin'?[admin]:active==='multi'?[admin,reader]:[];
 return <div className="workspace"><div className="workspace-content"><main className="dashboard workspace-start-dashboard"><h1>내 업무 공간</h1><div className="dashboard-main">
  <WorkspaceStart organizations={orgs} invitations={invitations} handoff={active==='handoff'?reader:active==='admin'?admin:null}
   organizationsError={active==='error'} invitationError={active==='error'} inviteFailed={false} email="demo@example.com" accept={mockAccept}/>
  <section className="panel organizations-panel" id="organizations"><h2>나의 조직</h2>
   <WorkspaceOrganizationRows organizations={orgs}/><OrganizationCreate action={mockCreate} initiallyOpen={active==='empty'}/>
  </section>
 </div></main></div></div>;
}
