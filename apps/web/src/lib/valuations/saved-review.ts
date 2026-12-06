import {parseValuationDateRange,parseValuationStatus,type ValuationStatusFilter} from './history-filter.ts';
import {parseAssessmentAssetQuery,parseValuationPage,valuationMaxPage,valuationPageSize} from './pagination.ts';

const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const idValue=(value:unknown)=>typeof value==='string'&&uuid.test(value)?value.toLowerCase():'';
export type SavedReviewSearch=Partial<Record<'record_status'|'record_from'|'record_to'|'page'|'asset'|'asset_page'|'asset_query'|'model',string|string[]>>;
export type SavedReviewContext={status:ValuationStatusFilter;from:string;to:string;page:number;asset:string;assetPage:number;assetQuery:string;model:string};
export function parseSavedReview(input:SavedReviewSearch):SavedReviewContext|null{
 const status=parseValuationStatus(input.record_status),range=parseValuationDateRange(input.record_from,input.record_to);
 if(!status||!range)return null;
 return {status,...range,page:parseValuationPage(input.page),asset:idValue(input.asset),assetPage:parseValuationPage(input.asset_page),
  assetQuery:parseAssessmentAssetQuery(input.asset_query),model:idValue(input.model)};
}
export function savedReviewQuery(view:SavedReviewContext, page=view.page,{picker=true,filters=true}:{picker?:boolean;filters?:boolean}={}){
 const q=new URLSearchParams();
 if(filters&&view.status!=='all')q.set('record_status',view.status);
 if(filters&&view.from)q.set('record_from',view.from);
 if(filters&&view.to)q.set('record_to',view.to);
 if(page>1)q.set('page',String(page));
 if(picker&&view.asset)q.set('asset',view.asset);
 if(picker&&view.assetPage>1)q.set('asset_page',String(view.assetPage));
 if(picker&&view.assetQuery)q.set('asset_query',view.assetQuery);
 if(picker&&view.model)q.set('model',view.model);
 return q;
}
export const savedReviewAnchor=(id?:string)=>id&&idValue(id)?'valuation-record-'+idValue(id):'valuation-records';
export function savedReviewHref(view:SavedReviewContext,page=view.page,id?:string){
 return '?'+savedReviewQuery(view,page)+'#'+savedReviewAnchor(id);
}
export function parseSavedReviewOrigin(raw:unknown){
 if(typeof raw!=='string'||raw.length>1500||!raw)return null;
 return parseSavedReview(Object.fromEntries(new URLSearchParams(raw)));
}
export function savedReviewPages(page:number,count:number,length:number){
 const total=Math.max(1,Math.ceil(count/valuationPageSize)),last=Math.min(total,valuationMaxPage);
 return {last,current:Math.min(page,last),capped:total>valuationMaxPage,
  start:length?(page-1)*valuationPageSize+1:0,end:length?(page-1)*valuationPageSize+length:0};
}
export function savedReviewRedirect(flag:string,form:FormData,mode:'detail'|'list',id?:string,value='1'){
 const submitted=form.get('from_list'),origin=parseSavedReviewOrigin(submitted);
 const query=new URLSearchParams([[flag,value]]);
 if(mode==='detail'){
  if(origin)query.set('from_list',savedReviewOriginValue(origin));
  return '?'+query;
 }
 if(origin){
  for(const [key,value] of savedReviewQuery(origin))query.set(key,value);
 }else{
  const datePage=parseValuationPage(form.get('page'));
  if(datePage>1)query.set('page',String(datePage));
 }
 return '?'+query+'#'+savedReviewAnchor(id);
}
export function mergeReviewFilters(href:string,view:SavedReviewContext|null){
 if(!view)return href;
 const hash=href.indexOf('#'),query=new URLSearchParams(href.slice(1,hash<0?undefined:hash));
 for(const [key,value] of savedReviewQuery(view,1,{picker:false}))query.set(key,value);
 return '?'+query+(hash<0?'':href.slice(hash));
}

export function savedReviewOriginValue(view:SavedReviewContext){
 return savedReviewQuery(view).toString()||'page=1';
}
