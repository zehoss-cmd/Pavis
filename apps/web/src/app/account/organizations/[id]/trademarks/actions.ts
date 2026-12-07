'use server';

import { revalidatePath } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { patentAccess } from '@/lib/patents/access';
import { parseTrademark, trademarkFilters, trademarkHref, uuid, type TrademarkState } from '@/domain/trademarks/registry';

export async function saveTrademark(org:string, id:string|null, version:string|null, returnFilters:ReturnType<typeof trademarkFilters>|null, previous:TrademarkState, form:FormData):Promise<TrademarkState> {
  if(!uuid.test(org)||(id&&!uuid.test(id))) notFound();
  const {supabase,canWrite}=await patentAccess(org);
  const parsed=parseTrademark(form);
  const fail=(error:string):TrademarkState=>({error,values:parsed.values,attempt:(previous.attempt??0)+1});
  if(!canWrite) return fail('상표를 저장할 권한이 없습니다.');
  if('error' in parsed) return fail(parsed.error);
  if(id&&(!version||!Number.isFinite(Date.parse(version)))) return fail('편집 화면을 새로 열고 다시 시도해 주세요.');
  const request=id
    ? supabase.from('trademark_assets').update(parsed.data).eq('organization_id',org).eq('id',id).eq('updated_at',version!).select('id').maybeSingle()
    : supabase.from('trademark_assets').insert({...parsed.data,organization_id:org}).select('id').single();
  const result=await Promise.resolve(request).catch(()=>null);
  if(!result) return fail('연결을 확인한 후 다시 저장해 주세요.');
  if(result.error) return fail(result.error.code==='23505'?'같은 관할에 동일한 출원번호 또는 등록번호가 이미 있습니다.':result.error.code==='23503'?'선택한 상표패밀리를 확인할 수 없습니다.':'상표를 저장하지 못했습니다. 입력값과 권한을 확인해 주세요.');
  if(!result.data) return fail('다른 사용자가 먼저 수정했거나 수정 권한이 바뀌었습니다. 입력값을 복사해 둔 뒤 새 탭에서 최신 기록을 확인해 주세요.');
  const base='/account/organizations/'+org+'/trademarks';
  revalidatePath(base);
  const detail=base+'/'+result.data.id;
  const href=returnFilters?trademarkHref(detail,trademarkFilters({q:returnFilters.q,status:returnFilters.status,jurisdiction:returnFilters.jurisdiction,family:returnFilters.family,renewal:returnFilters.renewal,quality:returnFilters.quality,page:String(returnFilters.page)})):detail;
  redirect(href+(href.includes('?')?'&':'?')+'saved=1');
}
