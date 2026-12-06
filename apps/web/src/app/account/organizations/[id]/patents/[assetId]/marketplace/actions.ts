'use server';

import { patentAccess } from '@/lib/patents/access';
import { readListingDraft, readListingRevision, type ListingDraftFeedback } from '@/domain/marketplace/listings';
import { notFound, redirect } from 'next/navigation';

function route(org:string,asset:string) {
 if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(asset))notFound();
 return `/account/organizations/${org}/patents/${asset}/marketplace`;
}

function reason(error:{code?:string}|null) {
 return error?.code==='40001'?'stale':error?.code==='22023'?'invalid':'write';
}

export async function saveListing(org:string,asset:string,_previous:ListingDraftFeedback,form:FormData):Promise<ListingDraftFeedback> {
 const {supabase,canWrite}=await patentAccess(org);
 if(!canWrite)notFound();
 const href=route(org,asset),data=readListingDraft(form),revision=readListingRevision(form);
 if(!data||revision===null)return {error:'invalid'};
 const {error}=await supabase.rpc('marketplace_save_draft',{
  p_org:org,p_asset:asset,p_revision:revision,p_category:data.category,p_mode:data.mode,
  p_headline:data.headline,p_summary:data.summary,
 });
 if(error)return {error:reason(error)};
 redirect(href+'?status=saved');
}

export async function moveListing(org:string,asset:string,operation:'publish'|'withdraw',form:FormData) {
 const {supabase,canWrite}=await patentAccess(org);
 if(!canWrite)notFound();
 const href=route(org,asset),revision=readListingRevision(form);
 if(revision===null || (operation==='publish' && form.get('confirmed')!=='yes'))redirect(href+'?error=invalid');
 const {error}=await supabase.rpc('marketplace_change_stage',{
  p_org:org,p_asset:asset,p_revision:revision,p_operation:operation,p_confirmed:form.get('confirmed')==='yes',
 });
 redirect(error?href+'?error='+reason(error):href+'?status='+operation);
}
