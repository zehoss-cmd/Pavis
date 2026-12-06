'use server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { maximumRecycleBatch,recycleContext,recycleRestorePlan,recycleReviewQuery,recycleSelection,validRecycleId,type RecyclePreview } from '@/domain/recycle/workbench';
import { recyclePlanSignature } from './review-plan';

const pathFor=(organization:string)=>`/account/organizations/${organization}/recycle-bin`;
const resultHref=(organization:string,params:URLSearchParams)=>`${pathFor(organization)}?${params}#recycle-results`;
const restoreError=(code:string|undefined)=>code==='23505'?'duplicate':code==='23503'?'linked':code==='P0002'?'gone':'restore';

export async function restoreRecord(form:FormData) {
 const org=form.get('organization'),record=form.get('record');
 if(!validRecycleId(org)||!validRecycleId(record))redirect('/account');
 const params=recycleContext(form.get('return_filters')),supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect('/login');
 const before=await supabase.rpc('registry_recycle_preview',{p_org:org,p_ids:[record]});
 const entry=(Array.isArray(before.data)?before.data as RecyclePreview[]:[]).find(row=>row.id===record);
 if(before.error||!entry){
  params.set('error',before.error?'restore':'gone');
  redirect(resultHref(org,params));
 }
 if(entry.duplicate_application||entry.already_exists||entry.dependency_kind||entry.model_missing){
  params.set('error',entry.duplicate_application?'duplicate':entry.already_exists?'restore':'linked');
  redirect(resultHref(org,params));
 }
 const {error}=await supabase.rpc('registry_recycle_restore',{p_org:org,p_id:record});
 if(error)params.set('error',restoreError(error.code));
 else{
  params.set('restored','1');
  params.set('restored_kind',entry.kind);params.set('restored_record',entry.record_id);
 }
 redirect(resultHref(org,params));
}

export async function restoreReviewed(form:FormData){
 const org=form.get('organization'),selected=recycleSelection(form.getAll('selected'));
 if(!validRecycleId(org))redirect('/account');
 const params=recycleContext(form.get('return_filters'));
 if(!selected?.length||selected.length>maximumRecycleBatch){
  params.set('error','selection');redirect(resultHref(org,params));
 }
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect('/login');
 const review=await supabase.rpc('registry_recycle_preview',{p_org:org,p_ids:selected});
 if(review.error){params.set('error','restore');redirect(resultHref(org,params));}
 const rows=(Array.isArray(review.data)?review.data:[]) as RecyclePreview[];
 const signature=form.get('review_signature');
 // State binding, not an authorization token. Preview and each restoration independently authorize.
 if(typeof signature!=='string'||signature!==recyclePlanSignature(org,user.id,selected,rows)){
  params.set('error','reconfirm');
  redirect(`${pathFor(org)}?${recycleReviewQuery(params,selected)}#recycle-review`);
 }
 const plan=recycleRestorePlan(selected,rows);
 const failed=new Set<string>();
 let restored=0,runtimeErrors=0,last:RecyclePreview|undefined;
 for(const row of plan.ordered){
  if(row.dependency_kind&&failed.has(row.dependency_kind+':'+row.dependency_id)){
   failed.add(row.kind+':'+row.record_id);runtimeErrors++;continue;
  }
  // Existing authority locks the archived row and enforces real FK/unique/expiry checks again.
  const result=await supabase.rpc('registry_recycle_restore',{p_org:org,p_id:row.id});
  if(result.error){failed.add(row.kind+':'+row.record_id);runtimeErrors++;continue;}
  restored++;last=row;
 }
 params.set('batch','1');
 params.set('completed',String(restored));
 params.set('excluded',String(plan.blocked.length));
 params.set('failed',String(runtimeErrors));
 if(last){params.set('restored_kind',last.kind);params.set('restored_record',last.record_id);}
 redirect(resultHref(org,params));
}
