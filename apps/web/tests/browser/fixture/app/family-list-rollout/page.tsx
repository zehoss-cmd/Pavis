import { FamilyListResult } from '../../../../../src/app/account/organizations/[id]/patents/families/list-result';
import { parseFamilyListView } from '../../../../../src/lib/patents/family-list';

async function manage(){'use server';}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}){
 const flags=await searchParams,{q,page,sort}=parseFamilyListView(flags);
 const rows=Array.from({length:3},(_,i)=>({id:'a'+i,name:'예시 패밀리 '+(page*10+i),updated_at:'2026-12-06T01:00:00Z'}));
 return <main><FamilyListResult path="/family-list-rollout" org="fixture" canWrite={flags.viewer!=='1'}
  rows={rows} count={53} page={page} q={q} sort={sort} manage={manage}/></main>;
}
