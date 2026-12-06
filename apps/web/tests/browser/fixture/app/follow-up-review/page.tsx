import '../../../../../src/app/workspace-lightning.css';
import '../../../../../src/app/account/organizations/[id]/patents/follow-up/follow-up.css';
import { FollowupWorkspace } from '../../../../../src/app/account/organizations/[id]/patents/follow-up/workspace';
import { readFollowupQuery,type Followup } from '../../../../../src/domain/patents/follow-up';
import { redirect } from 'next/navigation';
const path='/follow-up-review';
async function mockCreate(){'use server';redirect(path+'?result=created');}
async function mockChange(form:FormData){'use server';redirect(path+'?bucket=done&result='+String(form.get('operation')));}
const tasks:Followup[]=[
 {id:'example-one',asset_id:'example-patent',title:'유지 여부 검토',kind:'maintenance',due_date:'2026-12-04',status:'open',updated_at:'2026-12-04T12:00:00+00:00',assetTitle:'가상 포장 특허'},
 {id:'example-two',asset_id:'example-patent',title:'법적 상태 확인',kind:'verification',due_date:'2026-12-06',status:'open',updated_at:'2026-12-04T12:00:00+00:00',assetTitle:'가상 포장 특허'},
];
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 const q=await searchParams,view=readFollowupQuery(q),record=q.view!=='org';
 const rows=(view.bucket==='done'?[{...tasks[0],status:'done' as const}]:tasks.filter(t=>view.bucket==='open'||(view.bucket==='today'?t.due_date==='2026-12-06':t.due_date<'2026-12-06'))).filter(t=>!view.kind||t.kind===view.kind);
 return <div className="workspace"><div className="workspace-content"><main className="auth-page"><div className="auth-card patent-card follow-workspace">
  <h1>{record?'특허 후속 업무':'조직 후속 업무'}</h1>{q.result&&<p role="status">{q.result}</p>}
  <FollowupWorkspace base="/patents" record={record} href={path} today="2026-12-06" view={view} counts={{open:2,overdue:1,today:1,done:1}}
   rows={rows} canWrite={q.role!=='viewer'} create={record?mockCreate:undefined} change={mockChange} hasNext={false}/>
 </div></main></div></div>;
}
