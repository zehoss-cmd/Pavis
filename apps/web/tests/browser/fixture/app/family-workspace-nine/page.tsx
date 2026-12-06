import { FamilyListResult } from '../../../../../src/app/account/organizations/[id]/patents/families/list-result';
import { FamilyBrowserTools } from '../../../../../src/app/account/organizations/[id]/patents/families/family-browser-tools';
import { familyListAnchor,parseFamilyListView } from '../../../../../src/lib/patents/family-list';

async function manage(){'use server';}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}){
 const flags=await searchParams,{q,page,sort,size,mine,anchor}=parseFamilyListView(flags);
 const rows=Array.from({length:3},(_,i)=>({id:'bb000000-0000-4000-8000-'+String(i+1).padStart(12,'0'),
  name:'패밀리 '+(i+1),updated_at:'2026-12-06T01:00:00Z',linked_count:i+2,jurisdiction_count:2}));
 const path='/family-workspace-nine',org=flags.org||'fixture',account='fixture-account';
 return <main><FamilyBrowserTools account={account} org={org} path={path} q={q} sort={sort} size={size} mine={mine}
  mayRecall={!q&&!flags.sort&&!flags.anchor} remember={!!flags.sort} anchor={anchor?familyListAnchor(anchor):''}/>
  <FamilyListResult path={path} org={org} canWrite rows={rows} count={31} page={page} q={q} sort={sort} size={size} mine={mine} manage={manage}/></main>;
}
