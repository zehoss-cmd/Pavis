'use server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { recycleContext,restoredRecycleTarget,validRecycleId,type RecycleEntry } from '@/domain/recycle/workbench';
export async function restoreRecord(form:FormData) {
 const org=form.get('organization'),record=form.get('record');
 if(!validRecycleId(org)||!validRecycleId(record))redirect('/account');
 const path=`/account/organizations/${org}/recycle-bin`,params=recycleContext(form.get('return_filters')),supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect('/login');
 // Only derive the post-restore link from the already authorized RPC response, not a client record ID.
 const before=await supabase.rpc('registry_recycle_list',{p_org:org});
 const entry=(Array.isArray(before.data)?before.data as RecycleEntry[]:[]).find(row=>row.id===record);
 const target=entry&&restoredRecycleTarget(org,entry.kind,entry.record_id);
 const {error}=await supabase.rpc('registry_recycle_restore',{p_org:org,p_id:record});
 if(error){
  params.set('error',error.code==='23505'?'duplicate':error.code==='23503'?'linked':error.code==='P0002'?'gone':'restore');
 }else{
  params.set('restored','1');
  if(target&&entry){params.set('restored_kind',entry.kind);params.set('restored_record',target.id);}
 }
 redirect(`${path}?${params}#recycle-results`);
}
