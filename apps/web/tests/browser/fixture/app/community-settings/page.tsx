import '../../../../../src/app/workspace-lightning.css';
import {redirect} from 'next/navigation';
import {WorkspaceNavigation} from '../../../../../src/components/workspace-navigation';
import {CommunityCompanySettings} from '../../../../../src/app/account/organizations/[id]/community-settings';
const org='f6100000-0000-4000-8000-000000000002';
async function changeFixture(form:FormData){
 'use server';
 redirect('/community-settings?mode='+(form.get('company_name')==='allow'?'on':'off')+'&saved=1');
}
export default async function Page({searchParams}:{searchParams:Promise<{mode?:string;role?:string;saved?:string}>}){
 const flags=await searchParams;
 const organizations=flags.role==='outsider'?[]:[{id:org,name:'예시 조직'}];
 return <div className="workspace"><div className="workspace-body"><WorkspaceNavigation organizations={organizations} loadError={false}/>
  <div className="workspace-content"><main className="auth-page"><div className="auth-card">
   <h1>예시 조직 설정</h1>
   {!flags.role&&<CommunityCompanySettings organization={org} allowed={flags.mode==='on'} saved={flags.saved==='1'} action={changeFixture}/>}
  </div></main></div></div></div>;
}
