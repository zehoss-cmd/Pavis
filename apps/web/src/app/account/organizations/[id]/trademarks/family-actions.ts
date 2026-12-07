'use server';

import {notFound,redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {patentAccess} from '@/lib/patents/access';
import {uuid} from '@/domain/trademarks/registry';
import {parseFamily,trademarkSearchPattern,type FamilyState} from '@/domain/trademarks/workspace';

export async function saveTrademarkFamily(org:string,id:string|null,version:string|null,previous:FamilyState,form:FormData):Promise<FamilyState>{
 if(!uuid.test(org)||(id&&!uuid.test(id))) notFound();
 const {supabase,canWrite}=await patentAccess(org);
 const {name,description,error}=parseFamily(form);
 const fail=(message:string):FamilyState=>({error:message,name,description,attempt:(previous.attempt??0)+1});
 if(!canWrite) return fail('패밀리를 저장할 권한이 없습니다.');
 if(error) return fail(error);
 if(id&&(!version||!Number.isFinite(Date.parse(version)))) return fail('편집 화면을 다시 열어 주세요.');
 const payload={name,description:description||null};
 const request=id?supabase.from('trademark_families').update(payload).eq('organization_id',org).eq('id',id).eq('updated_at',version!).select('id').maybeSingle()
  :supabase.from('trademark_families').insert({...payload,organization_id:org}).select('id').single();
 const result=await Promise.resolve(request).catch(()=>null);
 if(!result||result.error) return fail(result?.error?.code==='23505'?'같은 이름의 패밀리가 이미 있습니다.':'패밀리를 저장하지 못했습니다. 다시 시도해 주세요.');
 if(!result.data) return fail('다른 사용자가 먼저 수정했습니다. 입력값을 복사해 두고 최신 내용을 확인해 주세요.');
 const base='/account/organizations/'+org+'/trademarks';
 revalidatePath(base,'layout');
 redirect(base+'/families?selected='+result.data.id+'&saved=1');
}

export async function searchTrademarkFamilyChoices(org:string,q:string){
 const {supabase,canWrite}=await patentAccess(org);
 if(!canWrite) return {error:true,items:[]};
 let query=supabase.from('trademark_families').select('id,name').eq('organization_id',org);
 const pattern=trademarkSearchPattern(typeof q==='string'?q:'');
 if(pattern) query=query.ilike('name',pattern);
 const {data,error}=await query.order('name').order('id').limit(50);
 return {error:!!error,items:(data??[]) as {id:string;name:string}[]};
}
