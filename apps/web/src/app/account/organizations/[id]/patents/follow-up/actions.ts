'use server';
import { notFound,redirect } from 'next/navigation';
import { patentAccess } from '@/lib/patents/access';
import { followupQuery,readFollowupFields,readFollowupQuery } from '@/domain/patents/follow-up';
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function target(org:string,asset:string|null,form:FormData){
 const path=`/account/organizations/${org}/patents${asset?'/'+asset:''}/follow-up`;
 const v=readFollowupQuery(Object.fromEntries(new URLSearchParams(String(form.get('view')??'').slice(0,120))));
 return path+followupQuery(v);
}
function finish(href:string,key:string,value:string):never{
 redirect(href+(href.includes('?')?'&':'?')+key+'='+value);
}
export async function createFollowup(org:string,asset:string,form:FormData){
 const {supabase,canWrite}=await patentAccess(org);
 if(!canWrite||!uuid.test(asset))notFound();
 const href=target(org,asset,form),fields=readFollowupFields(form);
 if(!fields)finish(href,'issue','invalid');
 const {error}=await supabase.from('patent_followups').insert({...fields,organization_id:org,asset_id:asset});
 if(error)finish(href,'issue','save');
 redirect(`/account/organizations/${org}/patents/${asset}/follow-up?result=created`);
}
export async function changeFollowup(org:string,asset:string|null,form:FormData){
 const {supabase,canWrite}=await patentAccess(org);
 if(!canWrite||(asset&&!uuid.test(asset)))notFound();
 const id=String(form.get('task')??''),revision=String(form.get('revision')??''),op=form.get('operation');
 const href=target(org,asset,form);
 if(!uuid.test(id)||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(revision))finish(href,'issue','invalid');
 const fields=op==='edit'?readFollowupFields(form):null;
 if(!['edit','done','open','remove'].includes(String(op))||(op==='edit'&&!fields))finish(href,'issue','invalid');
 const table=supabase.from('patent_followups');
 const update=op==='remove'?table.delete():table.update(fields??{status:op});
 let query=update.eq('organization_id',org).eq('id',id).eq('updated_at',revision);
 if(asset)query=query.eq('asset_id',asset);
 if(op==='done'||op==='open')query=query.eq('status',op==='done'?'open':'done');
 const {data,error}=await query.select('id').maybeSingle();
 if(error||!data)finish(href,'issue',error?'save':'stale');
 finish(href,'result',String(op));
}
