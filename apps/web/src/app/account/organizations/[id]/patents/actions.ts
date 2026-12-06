'use server';
import { portfolioOriginParams } from '@/domain/portfolios/origin';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { parseFamilyListView } from '@/lib/patents/family-list';
import { parseFamilySearch, savedFamilyContext } from '@/lib/patents/family-search';
import { qualityReturnQuery } from '@/domain/patents/quality';
import { patentListReturnQuery } from '@/lib/patents/search';
import { patentAccess } from '@/lib/patents/access';
import { normalizedNumber } from '@/lib/patents/csv-import';
import { readAssetEditVersion } from '@/domain/workspace/asset-edit';
import { patentVersionValues } from '@/domain/workspace/asset-edit-fields';
import type { AssetFormState } from './form-data';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const statuses = ['unknown','pending','granted','rejected','withdrawn','expired','lapsed','revoked'];
const root = (org:string) => `/account/organizations/${org}/patents`;
function read(form:FormData,key:string) { return String(form.get(key) || '').trim(); }
function date(value:string) { if (!value) return null; if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined; const d=new Date(value+'T00:00:00Z'); return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0,10)===value ? value : undefined; }
async function clientForUser() {
  const supabase=await createClient();
  const {data:{user},error}=await supabase.auth.getUser();
  if(error || !user) redirect('/login');
  return supabase;
}
export async function createFamily(form:FormData) {
  const org=read(form,'organization'),name=read(form,'name');
  if(!uuid.test(org)) redirect('/account?error=1');
  if(!name || Array.from(name).length>200) redirect(`${root(org)}/families?error=family`);
  const supabase=await clientForUser();
  const {error}=await supabase.from('patent_families').insert({organization_id:org,name});
  if(error) redirect(`${root(org)}/families?error=family`);
  redirect(`${root(org)}/families?created=1`);
}
export async function checkApplicationNumber(org: string, jurisdiction: string, number: string, asset?: string) {
  if (!uuid.test(org) || !/^[A-Z]{2}$/.test(jurisdiction) || number.length > 100 ||
      !normalizedNumber(number) || (asset && !uuid.test(asset))) {
    return { status: 'invalid' } as const;
  }
  const { supabase, canWrite } = await patentAccess(org);
  if (!canWrite) return { status: 'unavailable' } as const;

  let query = supabase.from('patent_assets').select('id,title')
    .eq('organization_id', org)
    .eq('jurisdiction', jurisdiction)
    .eq('application_number_normalized', normalizedNumber(number));
  if (asset) query = query.neq('id', asset);
  const { data, error } = await query.maybeSingle();
  if (error) return { status: 'unavailable' } as const;
  return data ? { status: 'duplicate', match: data } as const : { status: 'clear' } as const;
}

export async function saveAsset(_previous:AssetFormState,form:FormData):Promise<AssetFormState> {
  const org=read(form,'organization'), asset=read(form,'asset'), family=read(form,'family');
  if(!uuid.test(org) || (asset && !uuid.test(asset))) redirect('/account?error=1');
  const version=readAssetEditVersion(form.get('edit_version'));
  if(asset&&!version)return {error:'invalid'};
  const title=read(form,'title'), jurisdiction=read(form,'jurisdiction').toUpperCase(), number=read(form,'application_number'), source=read(form,'source'), status=read(form,'legal_status');
  const publication=read(form,'publication_number'), registration=read(form,'registration_number'), holder=read(form,'rights_holder'), inventors=read(form,'inventors');
  const filing=date(read(form,'filing_date')), priority=date(read(form,'priority_date')), verified=date(read(form,'verified_date'));
  if(!title || Array.from(title).length>300 || !/^[A-Z]{2}$/.test(jurisdiction) || number.length>100 || publication.length>100 || registration.length>100 || holder.length>500 || inventors.length>500 || source.length>500 || !statuses.includes(status) || (family && !uuid.test(family)) || filing===undefined || priority===undefined || verified===undefined) return {error:'invalid'};
  let supabase:Awaited<ReturnType<typeof createClient>>;
  try {
    supabase=await createClient();
    const {data:{user},error}=await supabase.auth.getUser();
    if(error || !user) return {error:'session'};
  } catch { return {error:'network'}; }
  const values={family_id:family || null,title,jurisdiction,application_number:number || null,publication_number:publication || null,registration_number:registration || null,rights_holder:holder || null,inventors:inventors || null,filing_date:filing,priority_date:priority,legal_status:status,source:source || null,verified_date:verified};
  let result;
  try { result=asset ? await supabase.from('patent_assets').update(values).eq('id',asset).eq('organization_id',org).eq('updated_at',version!).select('id').maybeSingle() : await supabase.from('patent_assets').insert({...values,organization_id:org}).select('id').single(); }
  catch { return {error:'network'}; }
  if(asset&&!result.error&&!result.data){
   try{
    const latest=await supabase.from('patent_assets').select('updated_at,title,jurisdiction,family_id,application_number,publication_number,registration_number,rights_holder,inventors,priority_date,filing_date,legal_status,verified_date,source').eq('organization_id',org).eq('id',asset).maybeSingle();
    if(latest.data&&latest.data.updated_at!==version)return {error:'conflict',conflict:{version:latest.data.updated_at,values:patentVersionValues(latest.data)}};
    if(!latest.error&&!latest.data)return {error:'missing'};
   }catch{return {error:'network'};}
  }
  if(result.error || !result.data) return {error:result.error?.code==='23505' ? 'duplicate' : result.status===0 ? 'network' : 'save'};
  const context=detailReturnContext(form);
  context.set('saved','1');
  context.set('edit_key',crypto.randomUUID());
  if (!asset && read(form,'save_intent')==='next') {
    const next=new URLSearchParams({registered:result.data.id});
    const returnList=context.get('return_list');
    if(returnList) next.set('return_list',returnList);
    redirect(`${root(org)}/register?${next}`);
  }
  redirect(`${root(org)}/${result.data.id}?${context}`);
}
function detailReturnContext(form:FormData) {
  const params=new URLSearchParams(read(form,'return_context'));
  const context=new URLSearchParams(savedFamilyContext({from_family:params.get('from_family'),family_q:params.get('family_q'),family_page:params.get('family_page'),return_family:params.get('return_family')}));
  const listQuery=patentListReturnQuery(params.get('return_list'));
  if(params.has('return_list') && (params.get('return_list')?.length??0)<=4096)context.set('return_list',listQuery);
  if(params.has('return_quality'))context.set('return_quality',qualityReturnQuery(params.get('return_quality')));
  for(const [key,value] of portfolioOriginParams(params.get('from_portfolio'),params.get('portfolio_origin')))context.set(key,value);
  return context;
}
export async function deleteAsset(form:FormData) {
  const org=read(form,'organization'), asset=read(form,'asset');
  if(!uuid.test(org)||!uuid.test(asset)) redirect('/account');
  const back=`${root(org)}/${asset}`, supabase=await clientForUser();
  const {data,error}=await supabase.from('patent_assets').delete().eq('organization_id',org).eq('id',asset).select('id').maybeSingle();
  const context=detailReturnContext(form);
  if(error || !data) {
    context.set('error',error?.code==='23503'?'linked':'delete');
    redirect(`${back}?${context}`);
  }
  const list=new URLSearchParams(context.get('return_list')??'');
  list.set('deleted','1');
  redirect(`${root(org)}?${list}`);
}
export async function manageFamily(form:FormData) {
  const org=read(form,'organization'),family=read(form,'family'),operation=read(form,'operation'),name=read(form,'name');
  if(!uuid.test(org)||!uuid.test(family)||!['update','delete'].includes(operation)) redirect('/account');
  const back=`${root(org)}/families`;
  const context=parseFamilySearch({q:read(form,'q'),page:read(form,'page')});
  const contextParams=new URLSearchParams();
  if(context.q) contextParams.set('q',context.q);
  if(context.page>1) contextParams.set('page',String(context.page));
  const list=parseFamilyListView({sort:form.get('sort'),size:form.get('size'),mine:form.get('mine')});
  if(list.sort!=='name') contextParams.set('sort',list.sort);
  if(list.size!==25) contextParams.set('size',String(list.size));
  if(list.mine) contextParams.set('mine','1');
  const suffix=contextParams.toString()?`&${contextParams.toString()}`:'';
  if(operation==='update' && (!name || Array.from(name).length>200)) redirect(`${back}?error=invalid${suffix}`);
  const supabase=await clientForUser();
  const result=operation==='update' ? await supabase.from('patent_families').update({name}).eq('organization_id',org).eq('id',family).select('id').maybeSingle() : await supabase.from('patent_families').delete().eq('organization_id',org).eq('id',family).select('id').maybeSingle();
  if(result.error || !result.data) redirect(`${back}?error=${result.error?.code==='23503'?'linked':'save'}${suffix}`);
  redirect(`${back}?${operation==='update'?'updated':'deleted'}=1${suffix}`);
}
